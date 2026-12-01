"""Convert the marked bookstore OpenAPI operations to authenticated MCP tools."""

import os
from contextlib import asynccontextmanager

import httpx
from fastapi import HTTPException
from fastmcp import FastMCP
from fastmcp.server.dependencies import get_http_headers
from starlette.middleware import Middleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from services.shared.security.endpoints import trusted_endpoint

from services.shared.auth import validate_bearer
from services.shared.limits import RequestLimits

from ..api.app import api
from .availability import ReservationAvailability


class BookstoreBearer:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            try:
                await validate_bearer(
                    Request(scope).headers.get("authorization"),
                    "bookstore",
                    "bookstore",
                )
            except HTTPException as exc:
                return await JSONResponse(
                    {"detail": exc.detail},
                    status_code=exc.status_code,
                    headers=exc.headers,
                )(scope, receive, send)
        await self.app(scope, receive, send)


async def forward_token(request):
    for header in list(request.headers):
        if header not in {"host", "content-length", "content-type", "accept"}:
            del request.headers[header]
    request.headers["Authorization"] = get_http_headers(include={"authorization"}).get(
        "authorization", ""
    )


def marked_spec():
    spec = api().openapi()
    paths = {}
    for path, methods in spec["paths"].items():
        marked = {}
        for method, operation in methods.items():
            if not isinstance(operation, dict) or "x-bookstore-tool" not in operation:
                continue
            # Authentication belongs to the transport and must never enter the model's input schema.
            parameters = [
                p for p in operation.get("parameters", []) if p["in"] != "header"
            ]
            marked[method] = {**operation, "parameters": parameters}
        if marked:
            paths[path] = marked
    return {**spec, "paths": paths}


def create_server(client):
    def add_policy(route, component):
        component.meta = {
            **(component.meta or {}),
            **route.extensions["x-bookstore-tool"],
        }

    @asynccontextmanager
    async def lifespan(_):
        async with client:
            yield

    server = FastMCP.from_openapi(
        marked_spec(),
        name="Bookstore",
        client=client,
        mcp_component_fn=add_policy,
        lifespan=lifespan,
    )
    server.add_middleware(ReservationAvailability())
    return server


def build():
    client = httpx.AsyncClient(
        base_url=trusted_endpoint(os.environ.get("TACT_BOOKSTORE_API_URL", "http://localhost:5174")),
        timeout=5,
        trust_env=False,
        event_hooks={"request": [forward_token]},
    )
    return create_server(client).http_app(
        path="/mcp",
        stateless_http=True,
        middleware=[Middleware(RequestLimits), Middleware(BookstoreBearer)],
    )


app = build()
