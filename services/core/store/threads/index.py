import hashlib
import json

from fastapi.responses import JSONResponse, Response
from services.workspace.history.folders.storage.lookup import folder_list


def summaries(db, owner, if_none_match):
    row = db.execute("SELECT revision FROM owners_revision WHERE owner=?", (owner,)).fetchone()
    revision = row[0] if row else 0
    signature = hashlib.sha256(f"threads-summary-v3\0{owner}\0{revision}".encode())
    tag = f'"{signature.hexdigest()}"'
    headers = {"ETag": tag, "Cache-Control": "private, no-cache", "Vary": "Authorization"}
    if if_none_match == tag:
        return Response(status_code=304, headers=headers)
    rows = db.execute(
        """SELECT t.*,r.id run_id,r.status,r.version run_version,v.revision FROM threads t
        JOIN threads_revision v ON v.owner=t.owner AND v.id=t.id
        LEFT JOIN runs r ON r.rowid=(SELECT x.rowid FROM runs x
            WHERE x.owner=t.owner AND x.thread_id=t.id ORDER BY x.rowid DESC LIMIT 1)
        WHERE t.owner=? ORDER BY t.last_message_at DESC,t.rowid DESC""",
        (owner,),
    )
    items = [
        {
            "id": r["id"],
            "title": r["title"],
            "agent_id": r["agent"],
            "folder_id": r["folder_id"],
            "archived": bool(r["archived"]),
            "bookmarks": json.loads(r["bookmarks"]),
            "last_message_at": r["last_message_at"],
            "last_user_message_at": r["last_user_message_at"],
            "estimated_user_message_at": r["estimated_user_message_at"],
            "queue_revision": r["queue_revision"],
            "queue_paused": bool(r["queue_paused"]),
            "metadataRevision": r["metadata_revision"],
            "run": {"id": r["run_id"], "status": r["status"], "version": r["run_version"]}
            if r["run_id"]
            else None,
            "revision": r["revision"],
        }
        for r in rows
    ]
    return JSONResponse({"threads": items, "folders": folder_list(db, owner)}, headers=headers)
