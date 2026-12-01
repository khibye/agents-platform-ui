"""Serve the compiled SPA and its immutable, Vite-fingerprinted assets."""
import os
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware import Middleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.responses import FileResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from .security import content_policy


def static_app(directory: Path) -> Starlette:
    policy = content_policy()

    async def entry(_request):
        return FileResponse(directory / "index.html", media_type="text/html")

    app = Starlette(routes=[
        Route(path, entry) for path in ("/", "/auth/callback", "/signed-out")
    ] + [Mount("/assets", app=StaticFiles(directory=directory / "assets"))],
        middleware=[Middleware(GZipMiddleware, minimum_size=1024)])

    async def headers(request, next_handler):
        response = await next_handler(request)
        asset = request.url.path.startswith("/assets/") and response.status_code in (200, 304)
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable" if asset else "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = policy
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    app.add_middleware(BaseHTTPMiddleware, dispatch=headers)
    return app


def create_app():
    dist = os.getenv("TACT_WEB_DIST")
    return static_app(Path(dist) if dist else Path(__file__).resolve().parents[2] / "web/dist")
