import sqlite3
import unicodedata
from contextlib import closing, contextmanager
from uuid import uuid4

from fastapi import HTTPException

from .branch import branch_inventory, branch_scope, delete_branch
from .lookup import folder_list, require_folder, require_revision, validate_parent


def name_key(name):
    return unicodedata.normalize("NFKC", name).casefold()


class FolderRepository:
    def __init__(self, connect):
        self.connect = connect

    @contextmanager
    def write(self):
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            try:
                yield db
            except sqlite3.IntegrityError as error:
                if error.sqlite_errorcode != sqlite3.SQLITE_CONSTRAINT_UNIQUE:
                    raise
                raise HTTPException(409, "A folder with this name already exists here.") from error

    def list(self, owner):
        with closing(self.connect()) as db:
            return folder_list(db, owner)

    def create(self, owner, data):
        with self.write() as db:
            validate_parent(db, owner, data.parent_id)
            folder_id = str(uuid4())
            db.execute(
                "INSERT INTO folders(id,owner,name,name_key,parent_id) VALUES (?,?,?,?,?)",
                (folder_id, owner, data.name, name_key(data.name), data.parent_id),
            )
            return require_folder(db, owner, folder_id)

    def update(self, owner, folder_id, patch):
        with self.write() as db:
            folder = require_revision(db, owner, folder_id, patch.revision)
            new = {**folder, **patch.model_dump(exclude_unset=True)}
            validate_parent(db, owner, new["parent_id"], folder_id)
            db.execute(
                """UPDATE folders SET name=?,name_key=?,parent_id=?,revision=revision+1
                   WHERE owner=? AND id=?""",
                (new["name"], name_key(new["name"]), new["parent_id"], owner, folder_id),
            )
            return require_folder(db, owner, folder_id)

    def dissolve(self, owner, folder_id, revision):
        with self.write() as db:
            folder = require_revision(db, owner, folder_id, revision)
            # Deferred references allow promotion of a child with the dissolved folder's name.
            db.execute("DELETE FROM folders WHERE owner=? AND id=?", (owner, folder_id))
            target = (folder["parent_id"], owner, folder_id)
            db.execute(
                "UPDATE folders SET parent_id=?,revision=revision+1 WHERE owner=? AND parent_id=?",
                target,
            )
            db.execute(
                "UPDATE threads SET folder_id=?,metadata_revision=metadata_revision+1 WHERE owner=? AND folder_id=?",
                target,
            )

    def preview_delete(self, owner, folder_id, revision):
        with closing(self.connect()) as db, db:
            db.execute("BEGIN")
            require_revision(db, owner, folder_id, revision)
            folders, chats = branch_inventory(db, owner, folder_id)
            return {
                "scope": branch_scope(owner, folder_id, folders, chats),
                "folders": len(folders),
                "chats": len(chats),
            }

    def delete_contents(self, owner, folder_id, revision, scope):
        with self.write() as db:
            require_revision(db, owner, folder_id, revision)
            return delete_branch(db, owner, folder_id, scope)
