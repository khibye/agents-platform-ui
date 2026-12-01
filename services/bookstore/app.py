from pathlib import Path

from fastapi import Request
from fastapi.staticfiles import StaticFiles

from services.shared.limits import RequestLimits

from .api.app import api
from .web import pages
from .web.identity import auth

app = api()
app.add_middleware(RequestLimits)
app.include_router(auth.router)
app.include_router(pages.router)
app.mount("/assets", StaticFiles(directory=Path(__file__).parent / "web" / "assets"))


@app.middleware("http")
async def protect_pages(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    )
    return response


@app.get("/health", include_in_schema=False)
def health():
    return {"status": "ready"}
