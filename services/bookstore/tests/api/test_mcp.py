import httpx
from fastmcp import Client

from services.bookstore.mcp.app import create_server, forward_token, marked_spec


async def test_openapi_conversion_and_http_call():
    sent = []

    def respond(request):
        sent.append(request.url.path)
        return httpx.Response(200, json={"available": 4})

    server = create_server(
        httpx.AsyncClient(
            base_url="http://bookstore", transport=httpx.MockTransport(respond)
        )
    )
    async with Client(server) as client:
        tools = {tool.name: tool for tool in await client.list_tools()}
        assert set(tools) == {
            "search_books",
            "get_book",
            "get_inventory",
            "reserve_book",
            "get_reservation",
            "book_evidence",
            "inventory_evidence",
            "reservation_evidence",
        }
        assert (
            tools["reserve_book"].meta["dangerous"]
            and tools["reserve_book"].meta["max_calls_per_run"] == 1
        )
        assert all(tool.meta["timeout"] == 5 for tool in tools.values())
        assert {key for key, tool in tools.items() if tool.meta["evidence"]} == {
            "book_evidence",
            "inventory_evidence",
            "reservation_evidence",
        }
        assert "authorization" not in str(marked_spec()["paths"]).lower()
        result = await client.call_tool(
            "get_inventory", {"book_id": "piranesi", "branch_id": "central"}
        )
        assert result.structured_content == {"available": 4}
        result = await client.call_tool(
            "reserve_book",
            {
                "book_id": "piranesi",
                "branch_id": "central",
                "quantity": 1,
                "request_id": "approval",
            },
        )
        assert result.structured_content == {"available": 4}
    assert sent == ["/api/inventory/central/piranesi", "/api/reservations"]


async def test_forward_only_delegated_bearer(monkeypatch):
    monkeypatch.setattr(
        "services.bookstore.mcp.app.get_http_headers",
        lambda **kw: {"authorization": "Bearer delegated"},
    )
    request = httpx.Request(
        "GET",
        "http://bookstore/api/books",
        headers={"Cookie": "private", "X-Other": "untrusted"},
    )
    await forward_token(request)
    assert request.headers["Authorization"] == "Bearer delegated"
    assert "cookie" not in request.headers and "x-other" not in request.headers


async def test_only_confirmed_stock_conflicts_become_tool_results():
    import pytest
    from fastmcp.exceptions import ToolError

    detail = {"code": "insufficient_stock"}

    def respond(request):
        return httpx.Response(409, json={"detail": detail})

    server = create_server(httpx.AsyncClient(
        base_url="http://bookstore", transport=httpx.MockTransport(respond)
    ))
    args = {"book_id": "piranesi", "branch_id": "central", "quantity": 2, "request_id": "same"}
    async with Client(server) as client:
        outcome = await client.call_tool("reserve_book", args)
        assert outcome.structured_content == {"status": "insufficient_stock"}
        detail = {"code": "operation_mismatch"}
        with pytest.raises(ToolError):
            await client.call_tool("reserve_book", args)
