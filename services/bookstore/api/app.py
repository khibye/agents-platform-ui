from fastapi import FastAPI

from .routes import catalog, evidence


def api():
    app = FastAPI(title="Bookstore", docs_url=None, redoc_url=None)
    app.include_router(catalog.router)
    app.include_router(evidence.router)
    return app
