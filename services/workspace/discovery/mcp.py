"""List tools from the MCPs registered with the workspace service."""

import asyncio
from contextlib import asynccontextmanager
from typing import Literal

import httpx
from fastapi import HTTPException
from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import FastMCPError
from mcp.shared.exceptions import McpError

from services.core.engine.bookstore.gateway import Gateway, ToolFailure
from services.shared.security.endpoints import trusted_endpoint

McpSource = Literal["office", "bookstore"]
POLICY_TYPES = {"dangerous": bool, "evidence": bool, "timeout": int, "max_calls_per_run": int}


def _direct_http_client(**options) -> httpx.AsyncClient:
    return httpx.AsyncClient(**(options | {"follow_redirects": False, "trust_env": False}))


@asynccontextmanager
async def office_client(endpoint: str, headers: dict[str, str] | None = None):
    transport = StreamableHttpTransport(
        endpoint, headers=headers, httpx_client_factory=_direct_http_client,
    )
    async with asyncio.timeout(8), Client(transport, timeout=5) as client:
        yield client


async def _office_tools(endpoint: str) -> list[dict]:
    async with office_client(endpoint) as client:
        return [tool.model_dump(by_alias=True, exclude_none=True) for tool in await client.list_tools()]


async def _bookstore_tools(token: str) -> list[dict]:
    gateway = Gateway()
    try:
        return await gateway.list_tools(token)
    finally:
        await gateway.close()


def _tool_summary(tool: dict) -> dict:
    name = tool.get("name") if isinstance(tool, dict) else None
    if not isinstance(name, str) or not name.strip():
        raise ValueError("The MCP did not provide a tool name.")
    metadata = tool.get("_meta")
    if not isinstance(metadata, dict):
        return {"name": name}
    policy = {key: metadata[key] for key, kind in POLICY_TYPES.items() if type(metadata.get(key)) is kind}
    return {"name": name, "_meta": policy} if policy else {"name": name}


class McpDiscovery:
    def __init__(self, office_endpoint: str):
        self.office_endpoint = trusted_endpoint(office_endpoint)

    async def list_tools(self, source: McpSource, token: str) -> dict[str, list[dict]]:
        try:
            catalog = await (_office_tools(self.office_endpoint) if source == "office" else _bookstore_tools(token))
            tools = [_tool_summary(tool) for tool in catalog]
            if len({tool["name"] for tool in tools}) != len(tools):
                raise ValueError("The MCP provided duplicate tool names.")
            return {"tools": tools}
        except (
            ExceptionGroup, OSError, ValueError, RuntimeError, httpx.HTTPError, FastMCPError, McpError, ToolFailure
        ) as exc:
            raise HTTPException(502, "Tool discovery is unavailable for this MCP.") from exc
