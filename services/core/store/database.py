"""Single-worker mock checkpointer. Each mutation is one serialized transaction."""

import json
import secrets
import sqlite3
import time
import uuid
from contextlib import closing, contextmanager
from pathlib import Path


def new_id() -> str:
    return str(uuid.uuid4())


def now_ms() -> int:
    return time.time_ns() // 1_000_000


def dump(value) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


class Database:
    def __init__(self, path, *, initialize=True):
        self.path = Path(path)
        if initialize:
            self.initialize()

    def initialize(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.read() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            for schema in ("schema.sql", "revisions.sql", "folders.sql"):
                conn.executescript((Path(__file__).parent / "schema" / schema).read_text())

            conn.executescript((Path(__file__).parent / "editing" / "migration.sql").read_text())

            conn.executescript((Path(__file__).parent / "threads/pagination/schema.sql").read_text())
            conn.execute("INSERT OR IGNORE INTO pagination_secret VALUES(1,?)", (secrets.token_bytes(32),))

        with self.write() as conn:
            columns = {row["name"] for row in conn.execute("PRAGMA table_info(events)")}
            if "run_version" not in columns:
                conn.execute("ALTER TABLE events ADD COLUMN run_version INTEGER")

            columns = {row["name"] for row in conn.execute("PRAGMA table_info(threads)")}
            if "queue_paused" not in columns:
                conn.execute("ALTER TABLE threads ADD COLUMN queue_paused INTEGER NOT NULL DEFAULT 0")

            if "folder_id" not in columns:
                conn.execute(
                    "ALTER TABLE threads ADD COLUMN folder_id TEXT REFERENCES folders(id) "
                    "DEFERRABLE INITIALLY DEFERRED"
                )
            conn.execute("CREATE INDEX IF NOT EXISTS threads_folder ON threads(owner,folder_id)")
            if "last_user_message_at" not in columns:
                conn.execute("ALTER TABLE threads ADD COLUMN last_user_message_at INTEGER")
                # Old rows have an exact send time only when the final stored message is the user's.
                conn.execute("""
                    UPDATE threads SET last_user_message_at=last_message_at
                    WHERE last_message_at>0 AND (
                        SELECT m.role FROM messages m JOIN runs r ON r.id=m.run_id
                        WHERE r.owner=threads.owner AND r.thread_id=threads.id
                        ORDER BY m.rowid DESC LIMIT 1
                    )='user'
                """)
            if "estimated_user_message_at" not in columns:
                conn.execute("ALTER TABLE threads ADD COLUMN estimated_user_message_at INTEGER")
            if "sent_at" not in {row["name"] for row in conn.execute("PRAGMA table_info(messages)")}:
                conn.execute("ALTER TABLE messages ADD COLUMN sent_at INTEGER")
                _recover_message_times(conn)

    @contextmanager
    def worker_lease(self):
        """A separate SQLite lock survives no longer than its process, including crashes."""
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(str(self.path) + ".worker", timeout=0)) as lock:
            try:
                lock.execute("BEGIN EXCLUSIVE")
            except sqlite3.OperationalError as exc:
                if exc.sqlite_errorcode == sqlite3.SQLITE_BUSY:
                    raise RuntimeError(
                        "This database already belongs to another Core worker."
                    ) from exc
                raise
            yield

    def connect(self):
        conn = sqlite3.connect(self.path, timeout=5, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    @contextmanager
    def read(self):
        conn = self.connect()
        try:
            yield conn
        finally:
            conn.close()

    @contextmanager
    def write(self):
        with self.read() as conn:
            conn.execute("BEGIN IMMEDIATE")
            try:
                yield conn
                conn.commit()
            except BaseException:
                conn.rollback()
                raise


def _recover_message_times(conn):
    # Only these two messages have exact timestamps in legacy thread metadata.
    conn.execute("""
        WITH latest AS (
            SELECT MAX(m.rowid) AS last_message,
                   MAX(CASE WHEN m.role='user' THEN m.rowid END) AS last_user_message,
                   t.last_message_at, t.last_user_message_at
            FROM threads t JOIN runs r ON r.owner=t.owner AND r.thread_id=t.id
            JOIN messages m ON m.run_id=r.id GROUP BY t.owner,t.id
        ), known AS (
            SELECT last_message AS position, last_message_at AS sent_at FROM latest
            WHERE last_message_at>0
            UNION ALL
            SELECT last_user_message, last_user_message_at FROM latest
            WHERE last_user_message!=last_message AND last_user_message_at>0
        )
        UPDATE messages SET sent_at=known.sent_at FROM known WHERE messages.rowid=known.position
    """)
