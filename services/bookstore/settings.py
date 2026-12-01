import os
from functools import lru_cache
from pathlib import Path

from services.shared.security.endpoints import trusted_endpoint

from .data.repository import Store


def origin():
    return trusted_endpoint(os.environ.get("TACT_BOOKSTORE_ORIGIN", "http://localhost:5174"), origin=True)


@lru_cache(maxsize=1)
def bookstore():
    return Store(Path(os.environ.get("TACT_DATA_DIR", ".data")) / "bookstore.sqlite3")
