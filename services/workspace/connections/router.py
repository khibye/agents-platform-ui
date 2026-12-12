"""Authenticated registration, connection status, and write-only credential API."""

from typing import Annotated, Callable
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.exc import IntegrityError

from services.shared.auth import Principal

from .adapter import MockMcpAdapter
from .contracts import ConnectionCheck, ConnectionDefinition, Credentials, Destination, HeaderValues
from .storage.repository import (
    ConnectionAccessDenied, ConnectionChanged, ConnectionRepository, SavedConnection,
)


def _public(connection: SavedConnection, user: Principal) -> dict:
    data = connection.definition.model_dump(mode="json")
    can_manage = connection.can_manage(user)
    if not can_manage:
        data.pop("admins")
        data.pop("policies")
    else:
        data["creator"] = connection.owner
        data["creatorUpn"] = user.upn if user.subject == connection.owner else connection.owner_upn
    return {
        "id": connection.id, **data, "canManage": can_manage,
    }


def connection_routes(
    principal_dependency: Callable,
    adapter: MockMcpAdapter,
    can_use_bookstore: Callable[[Principal], bool],
    chat_endpoint: str,
) -> APIRouter:
    router = APIRouter(prefix="/v1/mcp-connections")
    SignedIn = Annotated[Principal, Depends(principal_dependency)]

    def source_for(spec: Destination, user: Principal):
        source = adapter.source(spec)
        if source == "bookstore" and not can_use_bookstore(user):
            raise HTTPException(403, "The Bookstore MCP is not available to this account.")
        return source

    def repository(request: Request) -> ConnectionRepository:
        return request.app.state.mcp_connections

    def lookup(request: Request, id: UUID) -> SavedConnection:
        connection = repository(request).get(str(id))
        if connection is None:
            raise HTTPException(404, "This connection was not found.")
        return connection

    def format_headers(spec: Destination, values: HeaderValues) -> dict[str, str]:
        try:
            return spec.authentication.request_headers(values)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from None

    def access(request: Request, connection: SavedConnection, user: Principal) -> dict:
        source = source_for(connection.definition, user)
        authentication = connection.definition.authentication
        if authentication.mode == "personal_headers":
            stored = source and repository(request).get_credentials(connection, user.subject)
            status = "ready" if stored else "credentials_required"
        else:
            status = "ready" if source else "gateway_registration_required"
        policy = connection.definition.policies.get("list_offices")
        chat_available = source == "office" and (policy is None or policy.access == "allow")
        return {
            **_public(connection, user), "status": status,
            "chatAvailable": chat_available,
            "chatEndpoint": chat_endpoint if chat_available else None,
            "headers": [item.model_dump() for item in authentication.headers],
        }

    @router.get("")
    def list_connections(request: Request, user: SignedIn):
        allow_bookstore = can_use_bookstore(user)
        store = repository(request)
        connections = store.list()
        if any(connection.owner == user.subject and connection.owner_upn is None for connection in connections):
            store.backfill_owner(user)
        entries = [
            access(request, connection, user)
            for connection in connections
            if adapter.source(connection.definition) != "bookstore" or allow_bookstore
        ]
        return {"connections": entries}

    @router.post("/check")
    async def check_connection(spec: ConnectionCheck, user: SignedIn):
        source = source_for(spec, user)
        if spec.authentication.mode == "organizational_sso":
            if spec.credentials is not None:
                raise HTTPException(422, "Personal credentials are only for personal connections.")
            if source is None:
                return {"status": "gateway_registration_required", "tools": []}
            return {"status": "ready", "tools": await adapter.list_tools(source, user)}
        if spec.credentials is None:
            return {"status": "credentials_required", "tools": []}
        if source is None:
            raise HTTPException(409, "This MCP is unavailable for a credential check.")
        headers = format_headers(spec, spec.credentials)
        return {"status": "ready", "tools": await adapter.list_tools(source, user, headers)}

    @router.put("/{id}")
    def save_connection(request: Request, id: UUID, spec: ConnectionDefinition, user: SignedIn):
        source = source_for(spec, user)
        if spec.authentication.mode == "organizational_sso" and source is None:
            raise HTTPException(409, {"status": "gateway_registration_required"})
        try:
            saved = repository(request).save(str(id), user, spec)
        except ConnectionAccessDenied:
            raise HTTPException(403, "You cannot manage this connection.") from None
        except IntegrityError:
            raise HTTPException(409, "Connection changed. Try again.") from None
        return access(request, saved, user)

    @router.get("/{id}/access")
    def connection_access(request: Request, id: UUID, user: SignedIn):
        return access(request, lookup(request, id), user)

    @router.put("/{id}/credentials")
    async def set_credentials(request: Request, id: UUID, body: Credentials, user: SignedIn):
        connection = lookup(request, id)
        source = source_for(connection.definition, user)
        if connection.definition.authentication.mode != "personal_headers" or source is None:
            raise HTTPException(409, "This MCP is unavailable for a credential check.")
        headers = format_headers(connection.definition, body.values)
        await adapter.list_tools(source, user, headers)
        try:
            repository(request).set_credentials(connection, user.subject, headers)
        except ConnectionChanged:
            raise HTTPException(409, "Connection changed. Try again.") from None
        return access(request, connection, user)

    @router.delete("/{id}/credentials", status_code=204)
    def clear_credentials(request: Request, id: UUID, user: SignedIn):
        source_for(lookup(request, id).definition, user)
        repository(request).clear_credentials(str(id), user.subject)
        return Response(status_code=204)

    @router.delete("/{id}", status_code=204)
    def delete_connection(request: Request, id: UUID, user: SignedIn):
        try:
            repository(request).delete(str(id), user)
        except ConnectionAccessDenied:
            raise HTTPException(404, "This connection was not found.") from None
        return Response(status_code=204)

    @router.post("/{id}/tools/list_offices")
    async def list_offices(request: Request, id: UUID, user: SignedIn, arguments: dict):
        if arguments:
            raise HTTPException(422, "This tool does not accept arguments.")
        connection = lookup(request, id)
        if source_for(connection.definition, user) != "office":
            raise HTTPException(409, "This MCP does not provide office tools.")
        credentials = None
        if connection.definition.authentication.mode == "personal_headers":
            credentials = repository(request).get_credentials(connection, user.subject)
            if not credentials:
                raise HTTPException(409, {"status": "credentials_required"})
        policy = connection.definition.policies.get("list_offices")
        if policy and policy.access != "allow":
            raise HTTPException(403, "This tool requires access or approval.")
        try:
            return await adapter.list_offices(user, credentials.headers if credentials else None)
        except HTTPException as exc:
            if credentials and exc.detail == {"status": "credentials_rejected"}:
                repository(request).clear_credentials(
                    connection.id, user.subject, rejected=credentials,
                )
                raise HTTPException(409, {"status": "credentials_required"}) from None
            raise

    return router
