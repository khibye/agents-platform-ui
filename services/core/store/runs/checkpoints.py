import json

from services.core.store.database import dump

from .lifecycle import event


class Superseded(Exception):
    """Another command has advanced this worker's run."""


class Checkpoints:
    def __init__(self, store):
        self.store = store

    @staticmethod
    def check(db, run):
        current = db.execute("SELECT * FROM runs WHERE id=?", (run["id"],)).fetchone()
        if not current or current["status"] != "running" or current["version"] != run["version"]:
            raise Superseded()
        return current

    @staticmethod
    def status(state):
        if state.get("stop_requested") and (state.get("stage") != "saved" or "result" in state):
            return "stopped"
        if state.get("stage") == "review":
            return "approval"
        return "running"

    def save(self, run, state):
        with self.store.write() as db:
            current = self.check(db, run)
            if json.loads(current["state"]).get("stop_requested"):
                state = {**state, "stop_requested": True}
            status = self.status(state)
            db.execute(
                "UPDATE runs SET state=?,status=? WHERE id=?", (dump(state), status, run["id"])
            )
            if status == "approval":
                event(db, run["id"], "interrupt", state["interrupt"])
            elif status == "stopped":
                event(db, run["id"], "stopped", {})
        if status != "running":
            raise Superseded()

    def fail(self, run, reason):
        with self.store.write() as db:
            updated = db.execute(
                "UPDATE runs SET status='failed',error=? WHERE id=? AND status='running' AND version=?",
                (reason, run["id"], run["version"]),
            )
            if updated.rowcount:
                event(db, run["id"], "failed", {"message": reason})
