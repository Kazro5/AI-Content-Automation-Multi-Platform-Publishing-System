from datetime import timedelta

import pytest
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.core.security import create_access_token


@pytest.mark.parametrize(
    "method, path, body",
    [
        ("post", "/api/v1/webhooks/publish-result", {"post_id": 1, "platform": "instagram", "status": "success"}),
        ("put", "/api/v1/webhooks/analytics", {"published_post_id": 1, "likes": 5}),
        ("get", "/api/v1/analytics/collect", None),
        ("post", "/api/v1/posts/scheduled/dispatch", None),
    ],
)
def test_n8n_endpoints_reject_missing_or_wrong_secret(client, method, path, body):
    for headers in ({}, {"X-Webhook-Secret": "wrong"}):
        response = client.request(method, path, json=body, headers=headers)
        assert response.status_code == 401


def test_n8n_endpoints_are_closed_when_no_secret_is_configured(client, monkeypatch):
    monkeypatch.setattr(settings, "N8N_SHARED_SECRET", None)
    response = client.get("/api/v1/analytics/collect", headers={"X-Webhook-Secret": ""})
    assert response.status_code == 503


def test_settings_have_no_default_secrets(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY")
    monkeypatch.delenv("DATABASE_URL")
    with pytest.raises(ValidationError) as error:
        Settings(_env_file=None)
    assert {e["loc"][0] for e in error.value.errors()} == {"JWT_SECRET_KEY", "DATABASE_URL"}


@pytest.mark.parametrize(
    "change",
    [
        {"email": "not-an-email"},
        {"password": "short"},
        {"password": "p" * 73},
        {"name": ""},
    ],
)
def test_register_rejects_invalid_input(client, change):
    body = {"name": "A", "email": "a@example.com", "password": "long-enough", **change}
    assert client.post("/api/v1/auth/register", json=body).status_code == 422


def test_login_with_overlong_password_is_rejected_not_a_server_error(client, user):
    response = client.post(
        "/api/v1/auth/login", json={"email": "owner@example.com", "password": "p" * 200}
    )
    assert response.status_code == 401


def test_login_returns_a_working_token(client, user):
    login = client.post(
        "/api/v1/auth/login", json={"email": "owner@example.com", "password": "correct-horse"}
    )
    token = login.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "owner@example.com"


@pytest.mark.parametrize(
    "token",
    [
        "garbage",
        create_access_token({"sub": "1"}, expires_delta=timedelta(minutes=-1)),
        create_access_token({"sub": "not-a-number"}),
        create_access_token({}),
    ],
)
def test_bad_tokens_are_rejected(client, user, token):
    response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_users_cannot_read_or_publish_each_others_posts(client, post_id, other_user, n8n):
    assert client.get(f"/api/v1/posts/{post_id}", headers=other_user).status_code == 404
    response = client.post(
        f"/api/v1/posts/{post_id}/publish", headers=other_user, json={"platforms": ["instagram"]}
    )
    assert response.status_code == 404
    assert n8n.calls == []


def test_media_url_is_never_used_as_a_filesystem_path(client, user, tmp_path):
    target = tmp_path / "clip.mp4"
    response = client.post(
        "/api/v1/posts/upload",
        headers=user,
        json={"title": "t", "media_url": str(target), "content_type": "video"},
    )
    assert response.status_code == 200
    assert list(tmp_path.iterdir()) == []


def _login(client, password, email="owner@example.com"):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def test_repeated_failed_logins_are_throttled(client, user):
    for _ in range(5):
        assert _login(client, "wrong-password").status_code == 401

    blocked = _login(client, "correct-horse")
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    # Other accounts are not affected.
    assert _login(client, "x", email="someone@example.com").status_code == 401


def test_successful_login_clears_earlier_failures(client, user):
    for _ in range(4):
        _login(client, "wrong-password")
    assert _login(client, "correct-horse").status_code == 200
    for _ in range(4):
        assert _login(client, "wrong-password").status_code == 401


def test_unknown_email_still_runs_a_password_check(client, monkeypatch):
    # Without this, a missing account answers measurably faster than a wrong password.
    from app.api.routes import auth

    calls = []
    real_check = auth.verify_password
    monkeypatch.setattr(auth, "verify_password", lambda *a: calls.append(1) or real_check(*a))
    monkeypatch.setattr(
        "app.core.security.verify_password", lambda *a: calls.append(1) or real_check(*a)
    )

    assert _login(client, "anything", email="nobody@example.com").status_code == 401
    assert calls


def test_expired_login_failures_are_forgotten(monkeypatch):
    from app.core import security

    clock = [1000.0]
    monkeypatch.setattr(security.time, "monotonic", lambda: clock[0])
    limiter = security.LoginRateLimiter()
    limiter.SWEEP_THRESHOLD = 3
    for i in range(3):
        limiter.record_failure(("ip", f"user{i}@example.com"))

    clock[0] += security.settings.LOGIN_WINDOW_SECONDS + 1
    limiter.record_failure(("ip", "new@example.com"))

    assert list(limiter._failures) == [("ip", "new@example.com")]
