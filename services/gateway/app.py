import asyncio
import os
import secrets
from contextlib import asynccontextmanager
from typing import Annotated, Any
from urllib.parse import urlsplit, urlunsplit

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import ToolError

from services.shared.security.endpoints import trusted_endpoint

from services.shared.auth import Principal, principal_dependency
from services.shared.limits import RequestLimits

from .channel import gateway_channel_key
from .delegation import delegated_token

app = FastAPI(title="Tact MCP gateway", docs_url=None, redoc_url=None)
app.add_middleware(RequestLimits)
principal = principal_dependency()


def require_channel(x_tact_service: Annotated[str, Header()] = ""):
    if not secrets.compare_digest(
        x_tact_service.encode(), gateway_channel_key().encode()
    ):
        raise HTTPException(403, "Trusted service authentication required.")


@app.get("/health")
def health():
    return {"status": "ready"}


@asynccontextmanager
async def tool_client(endpoint, token, source):
    transport = StreamableHttpTransport(
        endpoint,
        headers={"Authorization": f"Bearer {token}"},
        httpx_client_factory=_mcp_http_client,
    )
    try:
        async with asyncio.timeout(12), Client(transport, timeout=7) as client:
            yield client
    except ToolError as exc:
        raise HTTPException(
            422, f"The {source} could not complete the requested operation."
        ) from exc
    except HTTPException:
        raise
    except (ExceptionGroup, OSError, RuntimeError, TimeoutError) as exc:
        raise HTTPException(502, f"The {source} tool service is unavailable.") from exc


def _mcp_http_client(**options):
    return httpx.AsyncClient(**(options | {"follow_redirects": False, "trust_env": False}))


@asynccontextmanager
async def bookstore_client(user):
    token = await delegated_token(user.token)
    endpoint = trusted_endpoint(os.environ.get("TACT_BOOKSTORE_MCP_URL", "http://localhost:8103/mcp"))
    async with tool_client(endpoint, token, "bookstore") as client:
        yield client


@asynccontextmanager
async def office_client(user):
    token = await delegated_token(user.token, "office-directory")
    endpoint = urlsplit(trusted_endpoint(os.environ.get("TACT_OFFICE_MCP_URL", "http://localhost:5180/mcp")))
    delegated_endpoint = urlunsplit(endpoint._replace(path="/delegated" + endpoint.path))
    async with tool_client(delegated_endpoint, token, "office directory") as client:
        yield client


@app.get("/tools", dependencies=[Depends(require_channel)])
async def list_tools(user: Annotated[Principal, Depends(principal)]):
    async with bookstore_client(user) as client:
        tools = await client.list_tools()
        return [tool.model_dump(by_alias=True, exclude_none=True) for tool in tools]


@app.post("/tools/{name}", dependencies=[Depends(require_channel)])
async def call_tool(
    name: str, arguments: dict[str, Any], user: Annotated[Principal, Depends(principal)]
):
    async with bookstore_client(user) as client:
        result = await client.call_tool(name, arguments)
        if not isinstance(result.structured_content, dict):
            raise HTTPException(502, "The bookstore tool returned an invalid result.")
        return result.structured_content


@app.get("/office/tools", dependencies=[Depends(require_channel)])
async def list_office_tools(user: Annotated[Principal, Depends(principal)]):
    async with office_client(user) as client:
        tools = await client.list_tools()
        return [tool.model_dump(by_alias=True, exclude_none=True) for tool in tools]


@app.post("/office/tools/list_offices", dependencies=[Depends(require_channel)])
async def list_offices(user: Annotated[Principal, Depends(principal)]):
    async with office_client(user) as client:
        result = await client.call_tool("list_offices", {})
        offices = (result.structured_content or {}).get("result")
        if not isinstance(offices, list) or not all(isinstance(office, str) for office in offices):
            raise HTTPException(502, "The office directory returned an invalid result.")
        return {"result": offices}
