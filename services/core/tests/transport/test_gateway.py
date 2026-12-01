import httpx
import pytest

from services.core.engine.bookstore.gateway import Gateway, ToolFailure


async def test_original_bearer_and_separate_service_credential(monkeypatch):
    monkeypatch.setenv("TACT_CORE_GATEWAY_KEY", "test-service")

    def tool(request):
        assert request.headers["Authorization"] == "Bearer original-bearer"
        assert request.headers["X-Tact-Service"] == "test-service"
        assert request.url.path == "/tools/search_books"
        return httpx.Response(200, json={"books": []})

    gateway = Gateway(transport=httpx.MockTransport(tool))
    try:
        assert await gateway.call("search_books", {}, "original-bearer") == {"books": []}
    finally:
        await gateway.close()


async def test_gateway_failure_does_not_return_sensitive_response(monkeypatch):
    monkeypatch.setenv("TACT_CORE_GATEWAY_KEY", "test-only")

    def unavailable(_):
        return httpx.Response(503, text="private source diagnosis")

    gateway = Gateway(transport=httpx.MockTransport(unavailable))
    try:
        with pytest.raises(ToolFailure):
            await gateway.call("get_inventory", {}, "test-token")
    finally:
        await gateway.close()


def test_gateway_rejects_cleartext_remote_transport(monkeypatch):
    monkeypatch.setenv("TACT_GATEWAY_URL", "http://external.example")
    with pytest.raises(ValueError):
        Gateway()
