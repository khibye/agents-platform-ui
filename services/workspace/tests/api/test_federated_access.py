"""Exercise the real issuer, signed bearer validator, workspace API and Core over ASGI HTTP."""
import base64
import hashlib
import secrets
from functools import partial
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient

from services.shared import auth
from services.workspace.app import create_app as workspace_app
from services.workspace.settings import Settings


def authorize(issuer, client):
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    host, scope = ("workspace.test", "workspace") if client == "tact-web" else ("bookstore.test", "bookstore")
    redirect = f"https://{host}/auth/callback"
    authorization = issuer.get("/authorize", params={
        "response_type": "code", "client_id": client, "redirect_uri": redirect,
        "state": secrets.token_urlsafe(16), "nonce": secrets.token_urlsafe(16),
        "scope": f"openid {scope}", "code_challenge_method": "S256", "code_challenge": challenge,
    })
    assert authorization.status_code == 302
    code = parse_qs(urlsplit(authorization.headers["location"]).query)["code"][0]
    response = issuer.post("/token", data={"client_id": client, "redirect_uri": redirect,
                           "code": code, "grant_type": "authorization_code", "code_verifier": verifier})
    assert response.status_code == 200
    return response.json()


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def apps(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path/"data"))
    monkeypatch.setenv("TACT_CORE_DB", str(tmp_path/"data"/"core.sqlite3"))
    monkeypatch.setenv("TACT_STEP_SECONDS", "0")
    monkeypatch.setenv("TACT_CHUNK_SECONDS", "0")
    monkeypatch.setenv("TACT_ISSUER", "https://issuer.test")
    monkeypatch.setenv("TACT_JWKS_URI", "https://issuer.test/jwks")
    monkeypatch.setenv("TACT_WEB_ORIGIN", "https://workspace.test")
    monkeypatch.setenv("TACT_BOOKSTORE_ORIGIN", "https://bookstore.test")
    from services.core.app import create_app as core_app
    from services.identity.app import create_app as identity_app

    idp = identity_app()
    # Route key-discovery HTTP to the real issuer ASGI application without binding host ports.
    client_factory = partial(httpx.AsyncClient, transport=httpx.ASGITransport(app=idp))
    monkeypatch.setattr(auth, "httpx", SimpleNamespace(AsyncClient=client_factory, HTTPError=httpx.HTTPError))
    monkeypatch.setattr(auth, "_keys", auth.SigningKeys())
    config = Settings(database_url=f"sqlite:///{tmp_path}/prefs.db")
    with TestClient(idp, base_url="https://issuer.test", follow_redirects=False) as issuer, TestClient(workspace_app(config)) as ws, TestClient(core_app()) as core:
        yield issuer, ws, core


def test_separate_principals_cannot_access_each_others_threads_or_preferences(apps, monkeypatch):
    issuer, ws, core = apps
    monkeypatch.setenv("TACT_MOCK_UPN", "charlie")
    charlie = bearer(authorize(issuer, "tact-web")["access_token"])
    original_message = {
        "thread_id": "private", "request_id": "first", "model": "bookstore", "stream": True,
        "messages": [{"role": "user", "content": "Schedule a meeting."}],
    }
    created = core.post("/v1/chat/completions", json=original_message, headers=charlie)
    assert created.status_code == 200 and "data: [DONE]" in created.text
    assert ws.patch("/v1/preferences", json={"revision": 0, "language": "he"}, headers=charlie).status_code == 200
    own = core.get("/v1/threads/private", headers=charlie).json()

    monkeypatch.setenv("TACT_MOCK_UPN", "dana")
    dana = bearer(authorize(issuer, "tact-web")["access_token"])
    assert core.get("/v1/threads", headers=dana).json()["threads"] == []
    assert core.get("/v1/threads/private/events", params={"run_id": own["run"]["id"]}, headers=dana).status_code == 404
    assert core.get("/v1/threads/private", headers=dana).status_code == 404
    assert core.patch("/v1/threads/private", json={"title": "New", "revision": 0}, headers=dana).status_code == 404
    assert core.delete("/v1/threads/private?revision=0", headers=dana).status_code == 404
    assert ws.get("/v1/preferences", headers=dana).json()["language"] == "en"
    assert ws.get("/v1/preferences", headers=charlie).json()["language"] == "he"

    renewed = bearer(authorize(issuer, "tact-web")["access_token"])
    assert renewed != dana
    assert core.get("/v1/threads", headers=renewed).json()["threads"] == []

    # A stale second tab repeating the first message must not resurrect a deleted chat.
    assert core.delete("/v1/threads/private?revision=0", headers=charlie).status_code == 204
    assert core.post("/v1/chat/completions", json=original_message, headers=charlie).status_code == 410
    assert core.get("/v1/threads", headers=charlie).json()["threads"] == []


def test_source_audience_and_identity_tokens_cannot_call_workspace_or_core(apps):
    issuer, ws, core = apps
    source = authorize(issuer, "bookstore-web")
    web = authorize(issuer, "tact-web")
    for token in (source["access_token"], web["id_token"]):
        assert ws.get("/v1/agents", headers=bearer(token)).status_code == 401
        assert core.get("/v1/threads", headers=bearer(token)).status_code == 401
