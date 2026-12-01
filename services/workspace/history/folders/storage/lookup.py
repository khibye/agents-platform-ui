from fastapi import HTTPException

FIELDS = "id, name, parent_id, revision"


def folder_list(db, owner):
    return [dict(row) for row in db.execute(
        f"SELECT {FIELDS} FROM folders WHERE owner=? ORDER BY name_key, id", (owner,),
    )]


def require_folder(db, owner, folder_id):
    row = db.execute(
        f"SELECT {FIELDS} FROM folders WHERE owner=? AND id=?", (owner, folder_id)
    ).fetchone()
    if row is None:
        raise HTTPException(404, "Folder not found.")
    return dict(row)


def require_revision(db, owner, folder_id, revision):
    row = require_folder(db, owner, folder_id)
    if row["revision"] != revision:
        raise HTTPException(409, "Folder changed. Refresh before updating it.")
    return row


def validate_parent(db, owner, parent_id, moving_id=None):
    if parent_id is None:
        return
    require_folder(db, owner, parent_id)
    if moving_id is None:
        return
    cycle = db.execute(
        """WITH RECURSIVE ancestors(id,parent_id) AS (
               SELECT id,parent_id FROM folders WHERE owner=? AND id=?
               UNION SELECT f.id,f.parent_id FROM folders f JOIN ancestors a ON f.id=a.parent_id
                 WHERE f.owner=?
           ) SELECT 1 FROM ancestors WHERE id=?""",
        (owner, parent_id, owner, moving_id),
    ).fetchone()
    if cycle:
        raise HTTPException(409, "A folder cannot be placed inside itself or its descendants.")
