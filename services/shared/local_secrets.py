"""Atomic private files used by the local development services."""

import os
import secrets
from pathlib import Path
from typing import Callable


def data_dir() -> Path:
    return Path(os.environ.get("TACT_DATA_DIR", ".tact-data")).resolve()


def private_material(path: Path, generate: Callable[[], bytes]) -> bytes:
    if path.exists():
        return path.read_bytes()
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    staged = path.with_name(f".{path.name}.{secrets.token_hex(12)}")
    with os.fdopen(os.open(staged, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as handle:
        handle.write(generate())
    try:
        try:
            os.link(staged, path)
        except FileExistsError:
            pass  # A concurrent worker already published the complete file.
    finally:
        staged.unlink(missing_ok=True)
    return path.read_bytes()


def service_gateway_secret() -> str:
    configured = os.environ.get("TACT_GATEWAY_SECRET")
    if configured:
        return configured
    return private_material(
        data_dir() / "gateway.secret", lambda: secrets.token_urlsafe(48).encode()
    ).decode()
