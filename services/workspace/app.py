from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from services.shared.auth import Principal, principal_dependency
from services.shared.limits import RequestLimits

from .catalog.models import CatalogResponse
from .catalog.provider import AgentCatalog
from .connections.adapter import MockMcpAdapter
from .connections.router import connection_routes
from .connections.storage.repository import ConnectionRepository
from .discovery.mcp import McpDiscovery, McpSource
from .storage.preferences.models import PreferencePatch, Preferences
from .settings import Settings
from .storage.database import WorkspaceDatabase
from .storage.preferences.repository import PreferenceRepository, RevisionConflict

workspace_user = principal_dependency()
SignedIn = Annotated[Principal, Depends(workspace_user)]


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_environment()
    catalog = AgentCatalog(settings.catalog_file, settings.core_origin)
    discovery = McpDiscovery(settings.office_mcp_url)
    connector = MockMcpAdapter(discovery, settings.bookstore_mcp_url)

    def can_use_bookstore(user: Principal) -> bool:
        return any(agent.id == "bookstore" for agent in catalog.list_for(user.scopes).agents)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        database = WorkspaceDatabase(settings.database_url)
        try:
            database.migrate()
            app.state.preferences = PreferenceRepository(database.engine)
            app.state.mcp_connections = ConnectionRepository(database.engine)
            yield
        finally:
            database.close()

    app = FastAPI(title="Tact workspace", version="1.0", lifespan=lifespan)
    app.add_middleware(RequestLimits)
    app.add_middleware(
        CORSMiddleware, allow_origins=[settings.web_origin],
        allow_methods=["GET", "PATCH", "POST", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type"], allow_credentials=False,
    )
    chat_endpoint = settings.core_origin.rstrip("/") + "/v1/chat/completions"
    app.include_router(connection_routes(workspace_user, connector, can_use_bookstore, chat_endpoint))

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        if request.url.path.startswith("/v1/mcp-connections"):
            return JSONResponse(
                {"detail": "Check the connection details and try again."}, status_code=422,
            )
        return await request_validation_exception_handler(request, exc)

    @app.middleware("http")
    async def response_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/v1/agents")
    def agents(user: SignedIn) -> CatalogResponse:
        return catalog.list_for(user.scopes)

    @app.get("/v1/mcp-tools/{source}")
    async def mcp_tools(source: McpSource, user: SignedIn):
        if source == "bookstore" and not can_use_bookstore(user):
            raise HTTPException(403, "The Bookstore MCP is not available to this account.")
        return await discovery.list_tools(source, user.token)

    @app.get("/v1/preferences")
    def preferences(request: Request, user: SignedIn) -> Preferences:
        return request.app.state.preferences.read(user.subject)

    @app.patch("/v1/preferences")
    def change_preferences(request: Request, user: SignedIn, patch: PreferencePatch) -> Preferences:
        try:
            return request.app.state.preferences.update(user.subject, patch)
        except RevisionConflict as exc:
            raise HTTPException(409, "Preferences changed. Refresh before trying again.") from exc

    return app


app = create_app()
