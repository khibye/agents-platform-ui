from types import SimpleNamespace

from fastapi.testclient import TestClient
from mcp.types import Tool

from services.gateway import app as gateway
from services.gateway.channel import gateway_channel_key


def test_discovery_forwards_mcp_schema_and_policy_using_delegation(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    expected = Tool(name="stock_link", description="Current availability",
                    inputSchema={"type": "object", "properties": {}}, _meta={"evidence": True})

    async def delegate(token):
        assert token == "ui-token"
        return "delegated-token"

    class Client:
        def __init__(self, transport, timeout):
            assert transport.headers["Authorization"] == "Bearer delegated-token"

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return False

        async def list_tools(self):
            return [expected]

    monkeypatch.setattr(gateway, "Client", Client)
    monkeypatch.setattr(gateway, "delegated_token", delegate)
    gateway.app.dependency_overrides[gateway.principal] = lambda: SimpleNamespace(token="ui-token")
    try:
        with TestClient(gateway.app) as client:
            assert client.get("/tools").status_code == 403
            response = client.get("/tools", headers={"X-Tact-Service": gateway_channel_key()})
            assert response.json() == [expected.model_dump(by_alias=True, exclude_none=True)]
    finally:
        gateway.app.dependency_overrides.clear()
