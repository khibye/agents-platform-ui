import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from services.core.api.http.routes import routes
from services.core.api.security.private_responses import PrivateResponses
from services.core.deep.factory import make_runtime
from services.shared.auth import principal_dependency
from services.shared.limits import RequestLimits
from services.workspace.conversations import metadata_router
from services.workspace.history.folders.router import folder_router


def create_app(runtime=None, auth=None):
    data = Path(os.getenv("TACT_DATA_DIR", ".data"))
    runtime = runtime or make_runtime(os.getenv("TACT_CORE_DB", data / "core.sqlite3"))
    auth = auth or principal_dependency()

    @asynccontextmanager
    async def lifespan(app):
        with runtime.store.worker_lease():
            runtime.store.initialize()
            runtime.recover()
            try:
                yield
            finally:
                await runtime.close()

    app = FastAPI(title="Tact Mock Agent Core", version="1.0", lifespan=lifespan)
    app.add_middleware(RequestLimits)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[os.getenv("TACT_WEB_ORIGIN", "http://localhost:5173")],
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "Last-Event-ID", "If-None-Match"],
        expose_headers=["ETag"],
    )
    app.add_middleware(PrivateResponses)
    app.include_router(routes(runtime, auth))
    app.include_router(folder_router(runtime.store.connect, auth))
    app.include_router(metadata_router(runtime.store.connect, auth))

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    return app


app = create_app()
