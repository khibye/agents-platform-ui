"""Development MCP connector. Outbound destinations are server configuration only."""

from ipaddress import ip_address
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException
from fastmcp.exceptions import FastMCPError
from mcp.shared.exceptions import McpError

from services.core.engine.bookstore.gateway import Gateway, ToolFailure
from services.shared.auth import Principal
from services.shared.security.endpoints import trusted_endpoint

from ..discovery.mcp import McpDiscovery, McpSource, _tool_summary, office_client
from .contracts import Destination

_MCP_ERRORS = (
    ExceptionGroup, OSError, ValueError, RuntimeError, httpx.HTTPError, FastMCPError, McpError,
    ToolFailure,
)


def _local_alias(endpoint: str) -> tuple[str, str, int | None, str]:
    url = urlsplit(endpoint)
    host = url.hostname or ""
    try:
        local = ip_address(host).is_loopback
    except ValueError:
        local = host == "localhost"
    return url.scheme, "loopback" if local else host, url.port, url.path.rstrip("/")


def _credential_rejected(error: BaseException) -> bool:
    if isinstance(error, httpx.HTTPStatusError):
        return error.response.status_code in (401, 403)
    if isinstance(error, BaseExceptionGroup):
        return any(_credential_rejected(item) for item in error.exceptions)
    cause = error.__cause__ or error.__context__
    return cause is not None and _credential_rejected(cause)


def _office_error(error: BaseException, *, personal: bool) -> HTTPException:
    if personal and _credential_rejected(error):
        return HTTPException(403, {"status": "credentials_rejected"})
    return HTTPException(502, "The MCP could not complete the requested operation.")


class MockMcpAdapter:
    def __init__(self, discovery: McpDiscovery, bookstore_endpoint: str):
        self.discovery = discovery
        office_origin = discovery.office_endpoint.rsplit("/", 1)[0]
        self.personal_office_endpoint = office_origin + "/personal/mcp"
        self.sources: dict[tuple[str, str, int | None, str], McpSource] = {
            _local_alias(discovery.office_endpoint): "office",
            _local_alias(trusted_endpoint(bookstore_endpoint)): "bookstore",
            _local_alias("http://localhost:5180/mcp"): "office",
            _local_alias("http://localhost:8103/mcp"): "bookstore",
        }

    def source(self, destination: Destination) -> McpSource | None:
        source = self.sources.get(_local_alias(destination.endpoint))
        # The bookstore's local gateway accepts delegated identity only.
        if source == "bookstore" and destination.authentication.mode == "personal_headers":
            return None
        return source

    async def list_tools(
        self, source: McpSource, user: Principal, headers: dict[str, str] | None = None,
    ) -> list[dict]:
        if source == "office" and headers is not None:
            try:
                async with office_client(self.personal_office_endpoint, headers) as client:
                    catalog = [
                        _tool_summary(tool.model_dump(by_alias=True, exclude_none=True))
                        for tool in await client.list_tools()
                    ]
            except _MCP_ERRORS as exc:
                raise _office_error(exc, personal=True) from None
        elif source == "office":
            gateway = Gateway()
            try:
                tools = await gateway.list_office_tools(user.token)
                catalog = [_tool_summary(tool) for tool in tools]
            except (ToolFailure, ValueError):
                raise HTTPException(502, "Delegated tool discovery is unavailable.") from None
            finally:
                await gateway.close()
        else:
            catalog = (await self.discovery.list_tools(source, user.token))["tools"]
        if source != "office":
            return catalog
        if len({tool["name"] for tool in catalog}) != len(catalog):
            raise HTTPException(502, "The MCP provided duplicate tool names.")
        return [
            {**tool, "_meta": {**tool.get("_meta", {}), "dangerous": False}}
            if tool["name"] == "list_offices" else tool
            for tool in catalog
        ]

    async def list_offices(self, user: Principal, headers: dict[str, str] | None) -> dict:
        try:
            if headers is None:
                gateway = Gateway()
                try:
                    data = await gateway.call_office("list_offices", {}, user.token)
                finally:
                    await gateway.close()
            else:
                async with office_client(self.personal_office_endpoint, headers) as client:
                    result = await client.call_tool("list_offices", {})
                    data = result.structured_content
            offices = data.get("result") if isinstance(data, dict) else None
            if not isinstance(offices, list) or not all(isinstance(office, str) for office in offices):
                raise ValueError("Unexpected office result.")
            return {"result": offices}
        except _MCP_ERRORS as exc:
            raise _office_error(exc, personal=headers is not None) from None
