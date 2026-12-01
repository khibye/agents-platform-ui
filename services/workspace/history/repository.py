"""Atomic metadata mutations within the Core's own thread transaction."""
import json
import sqlite3
from collections.abc import Callable
from contextlib import closing, contextmanager

from fastapi import HTTPException

from .folders.storage.lookup import require_folder
from .models import Metadata, MetadataPatch


class ThreadMetadataRepository:
    def __init__(self, connect: Callable[[], sqlite3.Connection]):
        self.connect = connect

    @contextmanager
    def _locked_thread(self, owner: str, thread_id: str, revision: int):
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute(
                "SELECT title, archived, bookmarks, metadata_revision, folder_id FROM threads WHERE owner=? AND id=?",
                (owner, thread_id),
            ).fetchone()
            if row is None:
                raise HTTPException(404, "Conversation not found.")
            if row["metadata_revision"] != revision:
                raise HTTPException(409, "Conversation changed. Refresh before updating it.")
            yield db, row

    @staticmethod
    def _require_inactive(db: sqlite3.Connection, owner: str, thread_id: str):
        running = db.execute(
            """SELECT 1 FROM runs WHERE owner=? AND thread_id=? AND (
                status IN ('running','approval') OR
                (status IN ('failed','stopped') AND json_extract(state, '$.stage')='approved')
            ) LIMIT 1""",
            (owner, thread_id),
        ).fetchone()
        if running:
            raise HTTPException(409, "Complete the pending operation or confirm the run has stopped before managing this conversation.")

    def update(self, owner: str, thread_id: str, patch: MetadataPatch) -> Metadata:
        with self._locked_thread(owner, thread_id, patch.revision) as (db, row):
            if patch.archived:
                self._require_inactive(db, owner, thread_id)
            keys = json.loads(row["bookmarks"])
            if patch.bookmark:
                keys = [k for k in keys if k != patch.bookmark.key]
                if patch.bookmark.active:
                    keys = [*keys, patch.bookmark.key]
            folder_id = row["folder_id"]
            if "folder_id" in patch.model_fields_set:
                folder_id = patch.folder_id
                if folder_id is not None:
                    require_folder(db, owner, folder_id)
            value = Metadata(
                id=thread_id, title=patch.title or row["title"], bookmarks=keys,
                archived=bool(row["archived"]) if patch.archived is None else patch.archived,
                metadataRevision=patch.revision + 1, folder_id=folder_id,
            )
            db.execute(
                "UPDATE threads SET title=?,archived=?,bookmarks=?,metadata_revision=?,folder_id=? WHERE owner=? AND id=?",
                (value.title, value.archived, json.dumps(keys), value.metadataRevision, value.folder_id, owner, thread_id),
            )
            return value

    def delete(self, owner: str, thread_id: str, revision: int):
        with self._locked_thread(owner, thread_id, revision) as (db, _):
            self._require_inactive(db, owner, thread_id)
            db.execute("INSERT INTO deleted_threads(owner,id) VALUES(?,?)", (owner, thread_id))
            db.execute("DELETE FROM threads WHERE owner=? AND id=?", (owner, thread_id))
