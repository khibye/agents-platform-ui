import os
from dataclasses import dataclass
from pathlib import Path

DEFAULT_CATALOG = Path(__file__).parent / "catalog" / "agents.json"


@dataclass(frozen=True)
class Settings:
    database_url: str = "sqlite:///.data/workspace.sqlite3"
    core_origin: str = "http://localhost:8000"
    web_origin: str = "http://localhost:5173"
    catalog_file: Path = DEFAULT_CATALOG
    office_mcp_url: str = "http://localhost:5180/mcp"
    bookstore_mcp_url: str = "http://localhost:8103/mcp"

    @classmethod
    def from_environment(cls):
        data = Path(os.getenv("TACT_DATA_DIR", ".data"))
        return cls(
            database_url=os.getenv("TACT_WORKSPACE_DATABASE_URL", f"sqlite:///{data / 'workspace.sqlite3'}"),
            core_origin=os.getenv("TACT_CORE_PUBLIC_URL", cls.core_origin),
            web_origin=os.getenv("TACT_WEB_ORIGIN", cls.web_origin),
            catalog_file=Path(os.getenv("TACT_AGENT_CATALOG", DEFAULT_CATALOG)),
            office_mcp_url=os.getenv("TACT_OFFICE_MCP_URL", cls.office_mcp_url),
            bookstore_mcp_url=os.getenv("TACT_BOOKSTORE_MCP_URL", cls.bookstore_mcp_url),
        )
