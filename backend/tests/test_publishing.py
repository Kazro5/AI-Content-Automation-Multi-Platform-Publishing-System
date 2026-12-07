from datetime import datetime, timedelta, timezone

import pytest
import requests


def published(client, user):
    return client.get("/api/v1/posts/published", headers=user).json()


def publish(client, user, post_id, **body):
    body.setdefault("platforms", ["instagram"])
    return client.post(f"/api/v1/posts/{post_id}/publish", headers=user, json=body)


def callback(client, headers, post_id, **body):
    body = {"post_id": post_id, "platform": "instagram", "status": "success", **body}
    return client.post("/api/v1/webhooks/publish-result", headers=headers, json=body)


def test_publish_sends_each_platform_to_n8n_with_the_secret(client, user, post_id, n8n, webhook_headers):
    response = publish(client, user, post_id, platforms=["Instagram", "LinkedIn", "instagram"])

    assert response.json()["platforms"] == ["instagram", "linkedin"]
    assert n8n.calls[0]["json"]["platforms"] == ["instagram", "linkedin"]
    assert n8n.calls[0]["headers"] == webhook_headers
    assert [r["status"] for r in published(client, user)] == ["pending", "pending"]


def test_edited_caption_is_what_gets_published(client, user, post_id, n8n):
    client.post(
        f"/api/v1/posts/{post_id}/generate",
        headers=user,
        json={"title": "Launch", "caption": "We shipped", "platforms": ["instagram"]},
    )
    publish(client, user, post_id, captions={"Instagram": "My edited caption"})

    assert n8n.calls[0]["json"]["captions"] == {"instagram": "My edited caption"}


@pytest.mark.parametrize("platforms", [[], ["myspace"]])
def test_publish_rejects_empty_or_unknown_platforms(client, user, post_id, platforms):
    assert publish(client, user, post_id, platforms=platforms).status_code == 422


@pytest.mark.parametrize(
    "status_code, error",
    [(404, None), (200, requests.ConnectionError("refused"))],
)
def test_post_is_marked_failed_when_n8n_cannot_take_it(client, user, post_id, n8n, status_code, error):
    n8n.status_code, n8n.error = status_code, error

    publish(client, user, post_id)

    [record] = published(client, user)
    assert record["status"] == "failed"
    assert "n8n" in record["response_message"]


def test_post_stays_pending_when_n8n_is_only_slow(client, user, post_id, n8n):
    n8n.error = requests.ReadTimeout()

    publish(client, user, post_id)

    assert published(client, user)[0]["status"] == "pending"


def test_callback_completes_the_pending_record(client, user, post_id, webhook_headers):
    publish(client, user, post_id)

    callback(client, webhook_headers, post_id, post_url="https://example.com/p/1")

    [record] = published(client, user)
    assert record["status"] == "success"
    assert record["platform_url"] == "https://example.com/p/1"
    [metrics] = client.get("/api/v1/analytics/", headers=user).json()
    assert metrics["likes"] == 0
    assert len(client.get("/api/v1/logs/", headers=user).json()) == 1


def test_failed_callback_does_not_claim_success(client, user, post_id, webhook_headers):
    publish(client, user, post_id)

    callback(client, webhook_headers, post_id, status="failed")

    [record] = published(client, user)
    assert (record["status"], record["response_message"]) == ("failed", "Publishing failed")


@pytest.mark.parametrize(
    "change, expected",
    [
        ({"post_id": 9999}, 404),
        ({"status": "banana"}, 422),
        ({"post_url": "javascript:alert(1)"}, 422),
    ],
)
def test_callback_rejects_bad_data(client, post_id, webhook_headers, change, expected):
    assert callback(client, webhook_headers, **{"post_id": post_id, **change}).status_code == expected


def schedule(client, user, post_id, when, **body):
    return client.post(
        f"/api/v1/posts/{post_id}/schedule",
        headers=user,
        json={"platforms": ["instagram"], "publish_at": when, **body},
    )


def dispatch(client, headers):
    return client.post("/api/v1/posts/scheduled/dispatch", headers=headers).json()


def test_due_post_is_published_exactly_once(client, user, post_id, n8n, webhook_headers):
    past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    schedule(client, user, post_id, past, captions={"instagram": "Scheduled caption"})
    assert n8n.calls == []

    assert len(dispatch(client, webhook_headers)["dispatched"]) == 1
    assert dispatch(client, webhook_headers) == {"dispatched": [], "failed": []}

    assert len(n8n.calls) == 1
    assert n8n.calls[0]["json"]["captions"] == {"instagram": "Scheduled caption"}
    assert published(client, user)[0]["status"] == "pending"


def test_future_post_is_not_dispatched_early(client, user, post_id, n8n, webhook_headers):
    # One hour ahead, written with a non-UTC offset to check the conversion.
    when = datetime.now(timezone(timedelta(hours=5))) + timedelta(hours=1)
    assert schedule(client, user, post_id, when.isoformat()).status_code == 200

    assert dispatch(client, webhook_headers)["dispatched"] == []
    assert n8n.calls == []


def test_due_post_without_any_caption_is_reported_as_failed(client, user, webhook_headers):
    post_id = client.post("/api/v1/posts/upload", headers=user, json={"title": "empty"}).json()["id"]
    schedule(client, user, post_id, "2020-01-01T00:00:00Z")

    assert len(dispatch(client, webhook_headers)["failed"]) == 1
    assert published(client, user)[0]["status"] == "failed"


@pytest.mark.parametrize("when", ["Mon, Jul 27, 9:00 AM", "2030-01-01T09:00:00"])
def test_schedule_requires_a_timezone_aware_iso_time(client, user, post_id, when):
    assert schedule(client, user, post_id, when).status_code == 422


def test_metrics_for_an_unknown_post_are_rejected(client, webhook_headers):
    response = client.put(
        "/api/v1/webhooks/analytics", headers=webhook_headers, json={"published_post_id": 999, "likes": 1}
    )
    assert response.status_code == 404
