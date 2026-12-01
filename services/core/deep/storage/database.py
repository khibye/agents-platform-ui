"""Keep graph checkpoints under the same deletion transaction as their conversation."""
from pathlib import Path

from langgraph.checkpoint.sqlite import SqliteSaver
from services.core.store.database import Database


class DeepDatabase(Database):
    def initialize(self):
        super().initialize()
        with self.read() as db:
            SqliteSaver(db).setup()
            db.executescript(Path(__file__).with_name("ownership.sql").read_text())
