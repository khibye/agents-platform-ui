"""Storage for public connection definitions and encrypted per-user credentials."""

import json
import os
from contextlib import contextmanager
from dataclasses import dataclass, field

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy import select
from sqlalchemy.engine import Connection, Engine

from services.shared.auth import Principal
from services.shared.local_secrets import data_dir, private_material
from services.workspace.storage.schema import mcp_connections, mcp_credentials

from ..contracts import ConnectionDefinition


class ConnectionAccessDenied(Exception):
    pass


class ConnectionChanged(Exception):
    pass


@dataclass(frozen=True)
class SavedConnection:
    id: str
    owner: str
    definition: ConnectionDefinition
    owner_upn: str | None

    def can_manage(self, principal: Principal) -> bool:
        if self.owner == principal.subject:
            return True
        upn = principal.upn.casefold()
        return any(
            (grant.type != "group" and grant.value.casefold() == upn)
            or (grant.type != "user" and grant.value.casefold() in principal.groups)
            for grant in self.definition.admins
        )


@dataclass(frozen=True)
class SavedCredentials:
    headers: dict[str, str] = field(repr=False)
    ciphertext: bytes = field(repr=False)


class ConnectionRepository:
    def __init__(self, engine: Engine):
        self.engine = engine

    @staticmethod
    def _cipher() -> Fernet:
        key = os.getenv("TACT_MCP_CREDENTIAL_KEY")
        local_key = data_dir() / "mcp-credentials.key"
        return Fernet(key.encode() if key else private_material(local_key, Fernet.generate_key))

    @contextmanager
    def _write(self):
        with self.engine.begin() as db:
            if db.dialect.name == "sqlite":
                db.exec_driver_sql("BEGIN IMMEDIATE")
            yield db

    @staticmethod
    def _connection(row) -> SavedConnection:
        definition = ConnectionDefinition.model_validate(row.definition)
        return SavedConnection(row.id, row.owner, definition, row.owner_upn)

    def _get(self, db: Connection, id: str, *, lock: bool = False) -> SavedConnection | None:
        query = select(mcp_connections).where(mcp_connections.c.id == id)
        row = db.execute(query.with_for_update() if lock else query).one_or_none()
        return self._connection(row) if row else None

    def list(self) -> list[SavedConnection]:
        with self.engine.connect() as db:
            rows = db.execute(select(mcp_connections).order_by(mcp_connections.c.id))
            return [self._connection(row) for row in rows]

    def get(self, id: str) -> SavedConnection | None:
        with self.engine.connect() as db:
            return self._get(db, id)

    def backfill_owner(self, user: Principal) -> None:
        with self._write() as db:
            db.execute(mcp_connections.update().where(
                mcp_connections.c.owner == user.subject, mcp_connections.c.owner_upn.is_(None),
            ).values(owner_upn=user.upn))

    def save(self, id: str, user: Principal, definition: ConnectionDefinition) -> SavedConnection:
        with self._write() as db:
            current = self._get(db, id, lock=True)
            if current is None:
                db.execute(mcp_connections.insert().values(
                    id=id, owner=user.subject, owner_upn=user.upn, definition=definition.model_dump(mode="json"),
                ))
                return SavedConnection(id, user.subject, definition, user.upn)
            if not current.can_manage(user):
                raise ConnectionAccessDenied()
            if current.owner != user.subject:
                definition = definition.model_copy(update={"admins": current.definition.admins})
            owner_upn = user.upn if current.owner == user.subject else current.owner_upn
            db.execute(mcp_connections.update().where(mcp_connections.c.id == id).values(
                definition=definition.model_dump(mode="json"), owner_upn=owner_upn,
            ))
            if current.definition.binding() != definition.binding():
                db.execute(mcp_credentials.delete().where(mcp_credentials.c.connection_id == id))
            return SavedConnection(id, current.owner, definition, owner_upn)

    def delete(self, id: str, user: Principal) -> None:
        with self._write() as db:
            current = self._get(db, id, lock=True)
            if not current or not current.can_manage(user):
                raise ConnectionAccessDenied()
            db.execute(mcp_credentials.delete().where(mcp_credentials.c.connection_id == id))
            db.execute(mcp_connections.delete().where(mcp_connections.c.id == id))

    @staticmethod
    def _credential_key(id: str, subject: str):
        return (mcp_credentials.c.connection_id == id) & (mcp_credentials.c.subject == subject)

    def get_credentials(self, connection: SavedConnection, subject: str) -> SavedCredentials | None:
        with self.engine.connect() as db:
            query = select(mcp_credentials).where(self._credential_key(connection.id, subject))
            row = db.execute(query).one_or_none()
        if row is None or row.binding != connection.definition.binding():
            return None
        try:
            payload = self._cipher().decrypt(row.ciphertext, ttl=86400)
            id, owner, binding, headers = json.loads(payload)
            if (id, owner, binding) != (connection.id, subject, row.binding):
                return None
            return SavedCredentials(headers, row.ciphertext)
        except (InvalidToken, ValueError):
            return None

    def set_credentials(self, connection: SavedConnection, subject: str, headers: dict[str, str]):
        binding = connection.definition.binding()
        payload = json.dumps((connection.id, subject, binding, headers)).encode()
        ciphertext = self._cipher().encrypt(payload)
        with self._write() as db:
            current = self._get(db, connection.id, lock=True)
            if current is None or binding != current.definition.binding():
                raise ConnectionChanged()
            db.execute(mcp_credentials.delete().where(self._credential_key(connection.id, subject)))
            db.execute(mcp_credentials.insert().values(
                connection_id=connection.id, subject=subject,
                binding=binding, ciphertext=ciphertext,
            ))

    def clear_credentials(
        self, id: str, subject: str, *, rejected: SavedCredentials | None = None,
    ) -> None:
        condition = self._credential_key(id, subject)
        if rejected:
            condition &= mcp_credentials.c.ciphertext == rejected.ciphertext
        with self._write() as db:
            db.execute(mcp_credentials.delete().where(condition))
