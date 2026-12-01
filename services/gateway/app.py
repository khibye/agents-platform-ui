import asyncio
import os
import secrets
from contextlib import asynccontextmanager
from typing import Annotated, Any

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
async def bookstore_client(user):
    token = await delegated_token(user.token)
    transport = StreamableHttpTransport(
        trusted_endpoint(os.environ.get("TACT_BOOKSTORE_MCP_URL", "http://localhost:8103/mcp")),
        headers={"Authorization": f"Bearer {token}"},
    )
    try:
        async with asyncio.timeout(12), Client(transport, timeout=7) as client:
            yield client
    except ToolError as exc:
        raise HTTPException(
            422, "The bookstore could not complete the requested operation."
        ) from exc
    except HTTPException:
        raise
    except (ExceptionGroup, OSError, RuntimeError, TimeoutError) as exc:
        raise HTTPException(502, "The bookstore tool service is unavailable.") from exc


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
