import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from fastmcp.exceptions import ToolError

from services.gateway import app as gateway
from services.gateway import delegation
from services.gateway.channel import gateway_channel_key
from services.identity.protocol.config import Client
from services.identity.tokens.signing import TokenSigner
from services.mock_mcp.app import app as office
from services.shared import auth
from services.shared.auth import Principal


@pytest.mark.parametrize("status,expected", [(200, None), (400, 403), (503, 502)])
@pytest.mark.parametrize("resource", ["bookstore", "office-directory"])
async def test_obo(monkeypatch, status, expected, resource):
    client = httpx.AsyncClient

    def build(**_):
        def reply(request):
            from urllib.parse import parse_qs

            form = parse_qs(request.content.decode())
            assert form["assertion"] == ["original"] and form["resource"] == [resource]
            assert form["requested_token_use"] == ["on_behalf_of"] and form[
                "client_secret"
            ] == ["client-secret"]
            return httpx.Response(status, json={"access_token": "scoped"})

        return client(transport=httpx.MockTransport(reply))

    monkeypatch.setattr(delegation.httpx, "AsyncClient", build)
    monkeypatch.setattr(delegation, "service_gateway_secret", lambda: "client-secret")
    if expected:
        with pytest.raises(HTTPException) as error:
            await delegation.delegated_token("original", resource)
        assert error.value.status_code == expected
    else:
        assert await delegation.delegated_token("original", resource) == "scoped"


@pytest.mark.parametrize(
    "result,expected",
    [
        ({"books": []}, 200),
        ([], 502),
        (ToolError("insufficient stock"), 422),
        (RuntimeError("unavailable"), 502),
    ],
)
def test_tool_bridge(monkeypatch, tmp_path, result, expected):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    principal = Principal("reader", "reader", "Reader", "ui-token")
    gateway.app.dependency_overrides[gateway.principal] = lambda: principal

    async def delegate(token):
        assert token == "ui-token"
        return "bookstore-token"

    class ToolClient:
        def __init__(self, transport, timeout):
            assert transport.headers["Authorization"] == "Bearer bookstore-token"

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return False

        async def call_tool(self, name, args):
            assert (name, args) == ("search_books", {"query": "dune"})
            if isinstance(result, Exception):
                raise result
            return type("Result", (), {"structured_content": result})()

    monkeypatch.setattr(gateway, "delegated_token", delegate)
    monkeypatch.setattr(gateway, "Client", ToolClient)
    try:
        with TestClient(gateway.app) as client:
            assert client.get("/health").is_success
            assert (
                client.post("/tools/search_books", json={"query": "dune"}).status_code
                == 403
            )
            response = client.post(
                "/tools/search_books",
                json={"query": "dune"},
                headers={"X-Tact-Service": gateway_channel_key()},
            )
            assert response.status_code == expected, response.text
    finally:
        gateway.app.dependency_overrides.clear()


def test_office_resource_rejects_platform_token_and_accepts_delegated_token(monkeypatch, tmp_path):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    signer = TokenSigner()

    async def key(_kid):
        return signer.public

    monkeypatch.setattr(auth._keys, "get", key)
    workspace = signer.access(Client("tact-web", "", "tact-platform", "workspace"), "reader")
    delegated = signer.access(
        Client("office-mcp", "", "office-directory", "office-directory"), "reader",
        act={"sub": "tact-gateway"},
    )
    request = {
        "jsonrpc": "2.0", "id": 1, "method": "initialize",
        "params": {"protocolVersion": "2025-06-18", "capabilities": {},
                   "clientInfo": {"name": "test", "version": "1"}},
    }
    with TestClient(office, base_url="http://localhost") as client:
        headers = {"Accept": "application/json, text/event-stream"}
        assert client.post("/mcp", json=request, headers=headers).is_success
        assert client.post("/delegated/mcp", json=request, headers=headers).status_code == 401
        assert client.post("/delegated/mcp", json=request, headers=headers | {
            "Authorization": f"Bearer {workspace}",
        }).status_code == 401
        assert client.post("/delegated/mcp", json=request, headers=headers | {
            "Authorization": f"Bearer {delegated}",
        }).is_success
