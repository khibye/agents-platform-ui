"""Keep graph checkpoints under the same deletion transaction as their conversation."""
from pathlib import Path

from langgraph.checkpoint.sqlite import SqliteSaver
from services.core.store.database import Database
from .legacy_age import estimate_legacy_ages


class DeepDatabase(Database):
    def initialize(self):
        super().initialize()
        with self.read() as db:
            SqliteSaver(db).setup()
            db.executescript(Path(__file__).with_name("ownership.sql").read_text())
        with self.write() as db:
            estimate_legacy_ages(db)
