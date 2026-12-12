import asyncio
import json
import time

from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from services.core.store.database import dump


def chunk(row, thread, run_id):
    kind = row["kind"]
    payload = json.loads(row["payload"])
    delta = {"role": "assistant"} if kind == "started" else {}
    if kind == "delta":
        delta["content"] = payload["text"]
    if kind == "progress":
        delta["reasoning_content"] = payload["text"]
    extension = {
        "version": 1,
        "type": kind,
        "thread_id": thread,
        "run_id": run_id,
        "cursor": row["cursor"],
        "payload": payload,
    }
    if row["run_version"] is not None:
        extension["run_version"] = row["run_version"]
    if kind == "final" and "sent_at" in payload:
        extension["sent_at"] = payload.pop("sent_at")
    return {
        "id": "chatcmpl-" + run_id,
        "object": "chat.completion.chunk",
        "model": "bookstore",
        "created": int(time.time()),
        "x_tact": extension,
        "choices": [
            {"index": 0, "delta": delta, "finish_reason": "stop" if kind == "final" else None}
        ],
    }


def stream(store, thread, run_id, owner, after):
    def read_batch(cursor):
        with store.read() as db:
            db.execute("BEGIN")
            run = db.execute(
                "SELECT status FROM runs WHERE id=? AND thread_id=? AND owner=?",
                (run_id, thread, owner),
            ).fetchone()
            if not run:
                raise HTTPException(404, "Run not found")
            rows = db.execute(
                "SELECT * FROM events WHERE run_id=? AND cursor>? ORDER BY cursor LIMIT 128",
                (run_id, cursor),
            ).fetchall()
            return run["status"], rows

    initial = read_batch(after)

    async def generate():
        cursor = after
        status, rows = initial
        heartbeat = time.monotonic()
        while True:
            for row in rows:
                cursor = row["cursor"]
                yield f"id: {cursor}\ndata: {dump(chunk(row, thread, run_id))}\n\n"
            if len(rows) < 128 and status != "running":
                yield "data: [DONE]\n\n"
                return
            if len(rows) < 128:
                await asyncio.sleep(0.04)
            if time.monotonic() - heartbeat > 10:
                yield ": keepalive\n\n"
                heartbeat = time.monotonic()
            try:
                status, rows = read_batch(cursor)
            except HTTPException:
                yield "data: [DONE]\n\n"
                return

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
