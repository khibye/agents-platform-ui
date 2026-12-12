"""Loopback-only sample MCP with fictional office information."""

import hmac
from typing import Literal, TypedDict

from fastapi import HTTPException
from fastmcp import FastMCP
from starlette.middleware import Middleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from services.shared.auth import validate_bearer


class OfficeAuthentication:
    """Run the same tools behind separately protected integration endpoints."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        path = scope.get("path") if scope["type"] == "http" else None
        if path == "/delegated/mcp":
            try:
                await validate_bearer(
                    Request(scope).headers.get("authorization"), "office-directory", "office-directory",
                )
            except HTTPException as exc:
                return await JSONResponse(
                    {"detail": exc.detail}, status_code=exc.status_code, headers=exc.headers,
                )(scope, receive, send)
            scope = {**scope, "path": "/mcp", "raw_path": b"/mcp"}
        if path == "/personal/mcp":
            # Published demo value. Authenticate at the MCP boundary in the mock as in production.
            expected = b"office-personal-demo"
            matched = any(
                hmac.compare_digest(value.removeprefix(b"Bearer "), expected)
                for _, value in scope["headers"]
            )
            if not matched:
                return await JSONResponse(
                    {"detail": "The Office Directory credential was rejected."}, status_code=401,
                )(scope, receive, send)
            scope = {**scope, "path": "/mcp", "raw_path": b"/mcp"}
        await self.app(scope, receive, send)


class Office(TypedDict):
    reception_hours: str
    address: str
    amenities: tuple[str, ...]
    meeting_rooms: tuple[str, ...]
    step_free_access: bool
    parking: str
    transit: str
    reception_email: str


OFFICES: dict[str, Office] = {
    "Cedar": {
        "reception_hours": "Mon–Fri, 09:00–17:00",
        "address": "14 Cedar Walk, Sample City",
        "amenities": ("Guest Wi-Fi", "Kitchenette", "Accessible restroom"),
        "meeting_rooms": ("Grove (4 seats)", "Canopy (10 seats)"),
        "step_free_access": True,
        "parking": "Visitor spaces by the east entrance.",
        "transit": "Route 4 to Cedar Walk, then a two-minute walk.",
        "reception_email": "cedar@example.test",
    },
    "Harbor": {
        "reception_hours": "Mon–Fri, 08:00–16:00",
        "address": "8 Harbor Lane, Sample City",
        "amenities": ("Guest Wi-Fi", "Bike racks", "Water station"),
        "meeting_rooms": ("Dock (6 seats)", "Beacon (12 seats)"),
        "step_free_access": True,
        "parking": "Short-stay visitor parking in the south lot.",
        "transit": "Route 7 to Harbor Square, then a four-minute walk.",
        "reception_email": "harbor@example.test",
    },
    "Maple": {
        "reception_hours": "Mon–Thu, 10:00–18:00",
        "address": "31 Maple Row, Sample City",
        "amenities": ("Guest Wi-Fi", "Quiet room", "Kitchenette"),
        "meeting_rooms": ("Leaf (4 seats)",),
        "step_free_access": False,
        "parking": "Street parking only.",
        "transit": "Route 2 to Maple Row, then a three-minute walk.",
        "reception_email": "maple@example.test",
    },
}

OfficeField = Literal[
    "reception_hours", "address", "amenities", "meeting_rooms", "parking", "transit", "reception_email",
]

server = FastMCP("Office Directory")


def _find_office(name: str) -> tuple[str, Office] | None:
    normalized = name.strip().casefold()
    for office, details in OFFICES.items():
        if office.casefold() == normalized:
            return office, details
    return None


def _office_detail(name: str, field: OfficeField) -> dict[str, str | tuple[str, ...]]:
    match = _find_office(name)
    if match is None:
        return {"status": "not_found"}
    office, details = match
    return {"office": office, field: details[field]}


@server.tool
def list_offices() -> list[str]:
    """List the offices in the mock directory."""
    return list(OFFICES)


@server.tool
def lookup_office(name: str) -> dict[str, str]:
    """Find a mock office by name and return its reception hours."""
    match = _find_office(name)
    if match is None:
        return {"status": "not_found"}
    office, details = match
    return {"office": office, "reception_hours": details["reception_hours"]}


@server.tool
def get_office_address(name: str) -> dict[str, str | tuple[str, ...]]:
    """Find the street address of a mock office."""
    return _office_detail(name, "address")


@server.tool
def get_reception_hours() -> dict[str, str]:
    """Compare reception opening hours across all mock offices."""
    return {name: details["reception_hours"] for name, details in OFFICES.items()}


@server.tool
def list_office_amenities(name: str) -> dict[str, str | tuple[str, ...]]:
    """List amenities at a mock office."""
    return _office_detail(name, "amenities")


@server.tool
def list_meeting_rooms(name: str) -> dict[str, str | tuple[str, ...]]:
    """List meeting rooms and seating capacities at a mock office."""
    return _office_detail(name, "meeting_rooms")


@server.tool
def find_accessible_offices() -> list[str]:
    """List mock offices with step-free access."""
    return [name for name, details in OFFICES.items() if details["step_free_access"]]


@server.tool
def get_parking_info(name: str) -> dict[str, str | tuple[str, ...]]:
    """Find visitor parking information for a mock office."""
    return _office_detail(name, "parking")


@server.tool
def get_transit_directions(name: str) -> dict[str, str | tuple[str, ...]]:
    """Find a nearby transit stop for a mock office."""
    return _office_detail(name, "transit")


@server.tool
def get_reception_contact(name: str) -> dict[str, str | tuple[str, ...]]:
    """Find a mock office's fictional reception email address."""
    return _office_detail(name, "reception_email")


app = server.http_app(
    path="/mcp",
    stateless_http=True,
    middleware=[
        Middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"]),
        Middleware(OfficeAuthentication),
    ],
)


async def health(_request):
    return JSONResponse({"status": "ready"})


app.add_route("/health", health)
