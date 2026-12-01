from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from services.shared.limits import RequestLimits

from services.identity.protocol import authorization, token
from services.identity.protocol.config import clients, discovery
from services.identity.storage.grants import GrantStore
from services.identity.tokens.signing import TokenSigner


def create_app():
    @asynccontextmanager
    async def lifespan(app):
        app.state.signer = TokenSigner()
        app.state.grants = GrantStore()
        yield

    app = FastAPI(
        title="Tact development federation service",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
    )
    app.add_middleware(RequestLimits, max_body_bytes=32768, oauth_errors=True)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[c.origin for c in clients().values()],
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )
    app.include_router(authorization.router)
    app.include_router(token.router)

    @app.middleware("http")
    async def response_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.get("/.well-known/openid-configuration")
    def metadata():
        return discovery()

    @app.get("/jwks")
    def jwks():
        return {"keys": [app.state.signer.jwk]}

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app


app = create_app()
