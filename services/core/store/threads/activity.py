"""Reconstruct progress and review receipts from the ordered reconnect log."""

import json
from collections import defaultdict

from .history.turn import TurnActivity


class ThreadActivity:
    def __init__(self, db, owner, thread):
        self.segments = defaultdict(lambda: [TurnActivity()])
        entries = db.execute(
            """SELECT e.run_id,e.kind,e.payload FROM events e JOIN runs r ON r.id=e.run_id
            WHERE r.owner=? AND r.thread_id=?
            AND e.kind IN ('progress','tool_decision','steered','interrupt','started','failed','stopped')
            ORDER BY e.cursor""",
            (owner, thread),
        )
        for entry in entries:
            segments = self.segments[entry["run_id"]]
            if entry["kind"] == "steered":
                segments.append(TurnActivity())
                continue
            segments[-1].record(entry["kind"], json.loads(entry["payload"]))

    def messages(self, rows):
        indices = defaultdict(lambda: -1)
        for row in rows:
            run_id = row["run_id"]
            message = {**dict(row), "result": json.loads(row["result"]) if row["result"] else None}
            if row["role"] == "user":
                indices[run_id] += 1
            else:
                segments = self.segments[run_id]
                index = indices[run_id]
                turn = segments[index] if 0 <= index < len(segments) else TurnActivity()
                message = {**message, **turn.snapshot(message["decision"])}
            yield message

    def latest(self, run_id, decision=None):
        return self.segments[run_id][-1].snapshot(decision)
