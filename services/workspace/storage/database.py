from pathlib import Path

from sqlalchemy import create_engine, select
from sqlalchemy.engine import make_url

from .schema import mcp_connections, mcp_credentials, preferences, versions


class WorkspaceDatabase:
    def __init__(self, url: str):
        config = make_url(url)
        if config.get_backend_name() not in ("sqlite", "postgresql"):
            raise ValueError("Workspace storage requires SQLite or PostgreSQL.")
        if config.drivername == "postgresql":
            config = config.set(drivername="postgresql+psycopg")
        if config.get_backend_name() == "sqlite" and config.database and config.database != ":memory:":
            Path(config.database).parent.mkdir(parents=True, exist_ok=True)
        self.engine = create_engine(config, pool_pre_ping=True)

    def migrate(self):
        with self.engine.begin() as db:
            # Serialize DDL across concurrently starting replicas.
            if db.dialect.name == "postgresql":
                db.exec_driver_sql("SELECT pg_advisory_xact_lock(20261126)")
            else:
                db.exec_driver_sql("BEGIN IMMEDIATE")
            versions.create(db, checkfirst=True)
            applied = set(db.scalars(select(versions.c.revision)))
            if applied - {1, 2, 3}:
                raise RuntimeError("Workspace database requires a newer application version.")
            if 1 not in applied:
                preferences.create(db)
                db.execute(versions.insert().values(revision=1))
            if 2 not in applied:
                mcp_connections.create(db)
                mcp_credentials.create(db)
                db.execute(versions.insert().values(revision=2))
            elif 3 not in applied:
                db.exec_driver_sql("ALTER TABLE workspace_mcp_connections ADD COLUMN owner_upn VARCHAR(512)")
            if 3 not in applied:
                db.execute(versions.insert().values(revision=3))

    def close(self):
        self.engine.dispose()
