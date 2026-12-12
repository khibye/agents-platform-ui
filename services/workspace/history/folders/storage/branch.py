"""Inventory and mutations of an owner-scoped folder branch."""

import hashlib
import json

from fastapi import HTTPException

from ...deletion import delete_thread


_BRANCH = """WITH RECURSIVE branch(id,revision) AS (
    SELECT id,revision FROM folders WHERE owner=? AND id=?
    UNION
    SELECT f.id,f.revision FROM folders f
    JOIN branch parent ON f.parent_id=parent.id WHERE f.owner=?
) """


def branch_inventory(db, owner, folder_id):
    tree = (owner, folder_id, owner)
    folders = [tuple(row) for row in db.execute(_BRANCH + "SELECT id,revision FROM branch ORDER BY id", tree)]
    chats = [
        tuple(row) for row in db.execute(
            _BRANCH + """SELECT t.id,t.folder_id,t.metadata_revision,v.revision
                       FROM threads t JOIN branch b ON b.id=t.folder_id
                       LEFT JOIN threads_revision v ON v.owner=t.owner AND v.id=t.id
                       WHERE t.owner=? ORDER BY t.id""",
            (*tree, owner),
        )
    ]
    return folders, chats


def branch_scope(owner, folder_id, folders, chats):
    contents = json.dumps([owner, folder_id, folders, chats], separators=(",", ":"))
    return hashlib.sha256(contents.encode()).hexdigest()


def delete_branch(db, owner, folder_id, scope):
    folders, chats = branch_inventory(db, owner, folder_id)
    if scope != branch_scope(owner, folder_id, folders, chats):
        raise HTTPException(409, "Folder contents changed. Review them before deleting.")
    for chat_id, *_ in chats:
        delete_thread(db, owner, chat_id)
    db.execute(
        _BRANCH + "DELETE FROM folders WHERE owner=? AND id IN (SELECT id FROM branch)",
        (owner, folder_id, owner, owner),
    )
    return {
        "deleted_chat_ids": [row[0] for row in chats],
        "deleted_folder_ids": [row[0] for row in folders],
    }
