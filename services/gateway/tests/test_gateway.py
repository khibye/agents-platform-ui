import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from fastmcp.exceptions import ToolError

from services.gateway import app as gateway
from services.gateway import delegation
from services.gateway.channel import gateway_channel_key
from services.shared.auth import Principal


@pytest.mark.parametrize("status,expected", [(200, None), (400, 403), (503, 502)])
async def test_obo(monkeypatch, status, expected):
    client = httpx.AsyncClient

    def build(**_):
        def reply(request):
            from urllib.parse import parse_qs

            form = parse_qs(request.content.decode())
            assert form["assertion"] == ["original"] and form["resource"] == [
                "bookstore"
            ]
            assert form["requested_token_use"] == ["on_behalf_of"] and form[
                "client_secret"
            ] == ["client-secret"]
            return httpx.Response(status, json={"access_token": "scoped"})

        return client(transport=httpx.MockTransport(reply))

    monkeypatch.setattr(delegation.httpx, "AsyncClient", build)
    monkeypatch.setattr(delegation, "service_gateway_secret", lambda: "client-secret")
    if expected:
        with pytest.raises(HTTPException) as error:
            await delegation.delegated_token("original")
        assert error.value.status_code == expected
    else:
        assert await delegation.delegated_token("original") == "scoped"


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
