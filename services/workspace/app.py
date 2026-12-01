from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from services.shared.auth import Principal, principal_dependency
from services.shared.limits import RequestLimits

from .catalog.models import CatalogResponse
from .catalog.provider import AgentCatalog
from .storage.preferences.models import PreferencePatch, Preferences
from .settings import Settings
from .storage.database import WorkspaceDatabase
from .storage.preferences.repository import PreferenceRepository, RevisionConflict

workspace_user = principal_dependency()
SignedIn = Annotated[Principal, Depends(workspace_user)]


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_environment()
    catalog = AgentCatalog(settings.catalog_file, settings.core_origin)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        database = WorkspaceDatabase(settings.database_url)
        try:
            database.migrate()
            app.state.preferences = PreferenceRepository(database.engine)
            yield
        finally:
            database.close()

    app = FastAPI(title="Tact workspace", version="1.0", lifespan=lifespan)
    app.add_middleware(RequestLimits)
    app.add_middleware(
        CORSMiddleware, allow_origins=[settings.web_origin], allow_methods=["GET", "PATCH"],
        allow_headers=["Authorization", "Content-Type"], allow_credentials=False,
    )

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
