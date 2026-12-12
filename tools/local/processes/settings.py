import os
import socket
from pathlib import Path

from ports import origins

ROOT = Path(__file__).resolve().parents[3]
SERVICES = (
    ("identity", 8100, "services.identity.app"),
    ("bookstore", 5174, "services.bookstore.app"),
    ("mcp", 8103, "services.bookstore.mcp.app"),
    ("office", 5180, "services.mock_mcp.app"),
    ("gateway", 8102, "services.gateway.app"),
    ("core", 8000, "services.core.app"),
    ("workspace", 8101, "services.workspace.app"),
)


def environment(offset: int) -> dict[str, str]:
    data = Path(os.environ.get("TACT_DATA_DIR", ROOT / ".data")).resolve()
    data.mkdir(mode=0o700, parents=True, exist_ok=True)
    return {
        **origins(offset),
        **os.environ,
        "TACT_DATA_DIR": str(data),
        "TACT_CORE_DB": os.getenv("TACT_CORE_DB", str(data / "core.sqlite3")),
        "TACT_WORKSPACE_DATABASE_URL": os.getenv(
            "TACT_WORKSPACE_DATABASE_URL", f"sqlite:///{data / 'workspace.sqlite3'}"
        ),
        "PYTHONUNBUFFERED": "1",
    }


def ensure_free(ports: list[int]) -> None:
    for port in ports:
        with socket.socket() as probe:
            if probe.connect_ex(("127.0.0.1", port)) == 0:
                raise SystemExit(f"Port {port} is in use. Stop the existing listener or use that stack.")


