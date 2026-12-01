"""Single-use codes and rotating refresh grants are atomically consumed in SQLite."""

import base64
import hashlib
import secrets
import sqlite3
import time
from contextlib import contextmanager

from services.shared.local_secrets import data_dir


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def pkce_challenge(verifier: str) -> str:
    return base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")


class GrantStore:
    def __init__(self):
        self.path = data_dir() / "identity" / "grants.sqlite"
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with self.connection() as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,sub TEXT NOT NULL,expires INTEGER NOT NULL);
              CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY,session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
                  client TEXT NOT NULL,scope TEXT NOT NULL,nonce TEXT NOT NULL,challenge TEXT NOT NULL,
                  kind TEXT NOT NULL,expires INTEGER NOT NULL);
              CREATE INDEX IF NOT EXISTS grants_session ON grants(session);
            """)

    @contextmanager
    def connection(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        try:
            db.execute("PRAGMA foreign_keys=ON")
            with db:
                db.execute("BEGIN IMMEDIATE")
                yield db
        finally:
            db.close()

    def session(self, cookie: str | None, subject: str, allow_new: bool) -> str | None:
        now = int(time.time())
        with self.connection() as db:
            db.execute("DELETE FROM sessions WHERE expires<=?", (now,))
            db.execute("DELETE FROM grants WHERE expires<=?", (now,))
            if (
                cookie
                and db.execute(
                    "SELECT 1 FROM sessions WHERE id=? AND sub=?", (digest(cookie), subject)
                ).fetchone()
            ):
                return cookie
            if not allow_new:
                return None
            sid = secrets.token_urlsafe(40)
            db.execute("INSERT INTO sessions VALUES(?,?,?)", (digest(sid), subject, now + 28800))
            return sid

    def create_code(self, sid: str, client: str, scope: str, nonce: str, challenge: str) -> str:
        code = secrets.token_urlsafe(40)
        with self.connection() as db:
            db.execute(
                "INSERT INTO grants VALUES(?,?,?,?,?,?,?,?)",
                (
                    digest(code),
                    digest(sid),
                    client,
                    scope,
                    nonce,
                    challenge,
                    "code",
                    time.time() + 90,
                ),
            )
        return code

    def redeem(self, grant: str, client: str, kind: str, verifier: str = ""):
        with self.connection() as db:
            if kind == "refresh":
                replay = db.execute(
                    "SELECT challenge FROM grants WHERE id=? AND client=? AND kind='rotated'",
                    (digest(grant), client),
                ).fetchone()
                if replay:
                    db.execute(
                        "DELETE FROM grants WHERE challenge=? AND kind IN ('refresh','rotated')",
                        (replay["challenge"],),
                    )
                    return None
            row = db.execute(
                """SELECT g.*, s.sub FROM grants g JOIN sessions s ON s.id=g.session
                WHERE g.id=? AND g.client=? AND g.kind=? AND MIN(g.expires,s.expires)>?""",
                (digest(grant), client, kind, time.time()),
            ).fetchone()
            if not row or (
                kind == "code"
                and not secrets.compare_digest(row["challenge"], pkce_challenge(verifier))
            ):
                return None
            if kind == "refresh":
                db.execute("UPDATE grants SET kind='rotated' WHERE id=?", (row["id"],))
            else:
                db.execute("DELETE FROM grants WHERE id=?", (row["id"],))
            replacement = None
            if "offline_access" in row["scope"].split():
                replacement = secrets.token_urlsafe(48)
                family = row["challenge"] if kind == "refresh" else secrets.token_urlsafe(24)
                db.execute(
                    "INSERT INTO grants VALUES(?,?,?,?,?,?,?,?)",
                    (
                        digest(replacement),
                        row["session"],
                        client,
                        row["scope"],
                        "",
                        family,
                        "refresh",
                        time.time() + 28800,
                    ),
                )
            return row["sub"], row["scope"], row["nonce"], row["session"], replacement

    def logout(self, cookie: str | None):
        if cookie:
            with self.connection() as db:
                db.execute("DELETE FROM sessions WHERE id=?", (digest(cookie),))
