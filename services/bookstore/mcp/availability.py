"""Expose the bookstore's definitive no-write response as structured MCP data."""

import httpx
from fastmcp.exceptions import ToolError
from fastmcp.server.middleware import Middleware
from fastmcp.tools import ToolResult


def insufficient_stock(error):
    cause = error.__cause__
    while cause is not None:
        if isinstance(cause, httpx.HTTPStatusError):
            if cause.response.status_code != 409:
                return False
            try:
                return cause.response.json() == {"detail": {"code": "insufficient_stock"}}
            except ValueError:
                return False
        cause = cause.__cause__
    return False


class ReservationAvailability(Middleware):
    async def on_call_tool(self, context, call_next):
        try:
            return await call_next(context)
        except ToolError as error:
            if context.message.name == "reserve_book" and insufficient_stock(error):
                return ToolResult(structured_content={"status": "insufficient_stock"})
            raise
