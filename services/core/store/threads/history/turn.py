"""Collect one turn's activity in durable cursor order."""


class TurnActivity:
    def __init__(self):
        self.progress = []
        self.receipts = []
        self.pending = None
        self.review_count = 0
        self.legacy_position = None

    def record(self, kind, payload):
        if kind == "progress":
            self.progress.append(payload["text"])
        elif kind == "tool_decision":
            self.receipts.append({**payload, "at": len(self.progress)})
        elif kind == "interrupt":
            # Edits replace the pending proposal before a decision resumes it.
            self.pending = payload.get("action_requests", [])
        elif kind == "started" and self.pending is not None:
            self.review_count += 1
            if len(self.pending) == 1 and self.pending[0].get("name"):
                self.legacy_position = {"tool": self.pending[0]["name"], "at": len(self.progress)}
            self.pending = None
        elif kind in ("failed", "stopped"):
            self.pending = None

    def snapshot(self, decision=None):
        receipts = self.receipts
        if (
            not receipts
            and self.review_count == 1
            and self.legacy_position
            and decision in ("approved", "rejected")
        ):
            receipts = [{**self.legacy_position, "outcome": decision}]
        return {"progress": self.progress, "receipts": receipts}
