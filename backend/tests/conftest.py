"""Test setup: a throwaway SQLite database and a fake n8n. No network is used."""
import os
import tempfile
from pathlib import Path

_db_file = Path(tempfile.mkdtemp()) / "test.db"

# Set before importing the app, because settings are read at import time.
# These override anything in a local backend/.env.
# Set TEST_DATABASE_URL to run against PostgreSQL instead (CI does both).
# The database is emptied before every test, so never point it at real data.
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{_db_file.as_posix()}"
os.environ["JWT_SECRET_KEY"] = "test-only-jwt-key-not-used-anywhere-else"
os.environ["N8N_SHARED_SECRET"] = "test-only-webhook-secret"
os.environ["N8N_WEBHOOK_URL_PUBLISH"] = "http://n8n.invalid/webhook/publish"
os.environ["OPENAI_API_KEY"] = ""

import pytest  # noqa: E402
import requests  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.security import login_limiter  # noqa: E402
from app.db.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services import publishing  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_database():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    login_limiter.reset()
    yield


class FakeN8n:
    """Records publish requests. Set ``status_code`` or ``error`` to simulate failure."""

    def __init__(self):
        self.calls = []
        self.status_code = 200
        self.error = None

    def post(self, url, json, headers, timeout):
        self.calls.append({"url": url, "json": json, "headers": headers})
        if self.error:
            raise self.error
        response = requests.Response()
        response.status_code = self.status_code
        return response


@pytest.fixture(autouse=True)
def n8n(monkeypatch):
    fake = FakeN8n()
    monkeypatch.setattr(publishing.requests, "post", fake.post)
    return fake


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def webhook_headers():
    return {"X-Webhook-Secret": os.environ["N8N_SHARED_SECRET"]}


def _register(client, email):
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "Test User", "email": email, "password": "correct-horse"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def user(client):
    return _register(client, "owner@example.com")


@pytest.fixture
def other_user(client):
    return _register(client, "other@example.com")


@pytest.fixture
def post_id(client, user):
    response = client.post(
        "/api/v1/posts/upload",
        headers=user,
        json={"title": "Launch", "original_caption": "We shipped", "content_type": "text"},
    )
    assert response.status_code == 200, response.text
    return response.json()["id"]
