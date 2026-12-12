from contextlib import asynccontextmanager
from types import SimpleNamespace
from uuid import uuid4

import httpx
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from mcp.types import Tool

from services.shared.auth import Principal
from services.workspace.app import create_app, workspace_user
from services.workspace.connections import adapter
from services.workspace.settings import Settings

API = "/v1/mcp-connections"
OFFICE = "http://127.0.0.1:5180/mcp"
PERSONAL = {"mode": "personal_headers", "headers": [{
    "name": "Authorization", "label": "Personal token",
    "instructions": "Copy your demo token.", "format": "bearer",
}]}
SSO = {"mode": "organizational_sso"}


def mock_app(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_MCP_CREDENTIAL_KEY", Fernet.generate_key().decode())
    settings = Settings(database_url=f"sqlite:///{tmp_path}/workspace.db")
    return create_app(settings), settings


def test_sso_requires_gateway_registration_and_uses_delegated_transport(tmp_path, monkeypatch):
    app, _ = mock_app(tmp_path, monkeypatch)
    calls = []

    class Gateway:
        async def list_office_tools(self, token):
            calls.append(("discover", token))
            return [{"name": "list_offices"}]

        async def call_office(self, tool, args, token):
            calls.append((tool, token))
            assert args == {}
            return {"result": ["Cedar"]}

        async def close(self):
            pass

    monkeypatch.setattr(adapter, "Gateway", Gateway)
    pathname = f"{API}/{uuid4()}"
    regular = {"endpoint": OFFICE, "authentication": SSO}
    unknown = {**regular, "endpoint": "https://unknown.example/mcp"}
    with TestClient(app) as client:
        assert client.post(f"{API}/check", json=regular).status_code == 401
        app.dependency_overrides[workspace_user] = lambda: Principal(
            "a", "alice@example.test", "Alice", "user-bearer",
        )
        assert client.post(f"{API}/check", json=unknown).json()["status"] == "gateway_registration_required"
        assert client.put(pathname, json={"name": "Unknown", **unknown}).status_code == 409
        assert calls == []
        assert client.post(f"{API}/check", json=regular).json() == {
            "status": "ready", "tools": [{"name": "list_offices", "_meta": {"dangerous": False}}],
        }
        defined = client.put(pathname, json={"name": "Directory", **regular})
        assert defined.json()["chatAvailable"] is True
        assert client.post(f"{pathname}/tools/list_offices", json={}).json() == {"result": ["Cedar"]}
        assert calls == [("discover", "user-bearer"), ("list_offices", "user-bearer")]


def test_personal_credentials_are_private_encrypted_and_destination_bound(tmp_path, monkeypatch):
    app, settings = mock_app(tmp_path, monkeypatch)
    secret = "alice-private-token"
    active_secret = secret
    calls = []
    actor = Principal("a", "alice@example.test", "Alice", "alice-sso")
    app.dependency_overrides[workspace_user] = lambda: actor

    @asynccontextmanager
    async def mock_office(endpoint, headers):
        assert endpoint == "http://localhost:5180/personal/mcp"
        calls.append((actor.subject, headers))
        if headers.get("Authorization") != f"Bearer {active_secret}":
            response = httpx.Response(401, request=httpx.Request("POST", endpoint))
            response.raise_for_status()

        async def list_tools():
            return [Tool(name="list_offices", inputSchema={"type": "object"})]

        async def call_tool(name, args):
            assert (name, args) == ("list_offices", {})
            return SimpleNamespace(structured_content={"result": ["Cedar"]})

        yield SimpleNamespace(list_tools=list_tools, call_tool=call_tool)

    monkeypatch.setattr(adapter, "office_client", mock_office)
    pathname = f"{API}/{uuid4()}"
    definition = {"name": "Directory", "endpoint": OFFICE, "authentication": PERSONAL}
    with TestClient(app) as client:
        assert client.put(pathname, json=definition).json()["status"] == "credentials_required"
        assert client.post(f"{pathname}/tools/list_offices", json={}).json() == {
            "detail": {"status": "credentials_required"},
        }
        unreachable = client.post(f"{API}/check", json={
            "endpoint": "https://unknown.example/mcp", "authentication": PERSONAL,
            "credentials": {"Authorization": secret},
        })
        assert unreachable.status_code == 409
        assert not calls
        bad = client.put(f"{pathname}/credentials", json={"values": {"Authorization": "wrong"}})
        assert bad.status_code == 403 and bad.json() == {"detail": {"status": "credentials_rejected"}}
        malformed = client.put(f"{pathname}/credentials", json={"values": [secret]})
        assert malformed.status_code == 422 and secret not in malformed.text
        connected = client.put(f"{pathname}/credentials", json={"values": {"Authorization": secret}})
        assert connected.json()["status"] == "ready" and secret not in connected.text
        assert client.post(f"{pathname}/tools/list_offices", json={}).json() == {"result": ["Cedar"]}
        assert calls[-2:] == [("a", {"Authorization": f"Bearer {secret}"})] * 2
        active_secret = "replacement-test-token"
        expired = client.post(f"{pathname}/tools/list_offices", json={})
        assert expired.json() == {"detail": {"status": "credentials_required"}}
        assert client.get(f"{pathname}/access").json()["status"] == "credentials_required"
        active_secret = secret
        assert client.put(f"{pathname}/credentials", json={
            "values": {"Authorization": secret},
        }).json()["status"] == "ready"

    restarted = create_app(settings)
    restarted.dependency_overrides.update(app.dependency_overrides)
    with TestClient(restarted) as client:
        assert client.get(f"{pathname}/access").json()["status"] == "ready"
        actor = Principal("b", "bob@example.test", "Bob", "bob-sso")
        listed = client.get(API).json()["connections"][0]
        assert listed["status"] == "credentials_required"
        assert listed["canManage"] is False and "creator" not in listed and secret not in str(listed)
        assert client.put(pathname, json=definition).status_code == 403
        assert client.delete(pathname).status_code == 404
        actor = Principal("a", "alice@example.test", "Alice", "alice-sso")
        edited = client.put(pathname, json={**definition, "endpoint": "https://different.example/mcp"})
        assert edited.json()["status"] == "credentials_required"
        assert client.get(f"{pathname}/access").json()["chatAvailable"] is False
    assert secret.encode() not in (tmp_path / "workspace.db").read_bytes()


def test_group_admins_can_edit_without_replacing_ownership_or_grants(tmp_path, monkeypatch):
    app, _ = mock_app(tmp_path, monkeypatch)
    actor = Principal("owner", "alice@example.test", "Alice", "")
    app.dependency_overrides[workspace_user] = lambda: actor
    pathname = f"{API}/{uuid4()}"
    original = {
        "name": "Shared Directory", "endpoint": OFFICE, "authentication": SSO,
        "admins": [{"type": "address", "value": "directory-admins@example.test"}],
    }
    with TestClient(app) as client:
        created = client.put(pathname, json=original)
        assert created.status_code == 200 and created.json()["creator"] == "owner"
        assert created.json()["creatorUpn"] == "alice@example.test"
        actor = Principal(
            "delegate", "bob@example.test", "Bob", "",
            groups=frozenset({"directory-admins@example.test"}),
        )
        saved = client.put(pathname, json={**original, "name": "New Directory", "admins": []})
        assert saved.status_code == 200
        assert saved.json()["name"] == "New Directory"
        assert saved.json()["admins"] == original["admins"]
        assert saved.json()["creator"] == "owner"
        assert saved.json()["creatorUpn"] == "alice@example.test"
        assert client.delete(pathname).status_code == 204
