from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.engine import Engine

from .models import PreferencePatch, Preferences
from ..schema import preferences


class RevisionConflict(Exception):
    """A different session updated this user's preferences first."""


class PreferenceRepository:
    def __init__(self, engine: Engine):
        self.engine = engine

    def read(self, owner: str) -> Preferences:
        with self.engine.connect() as db:
            row = db.execute(select(preferences).where(preferences.c.owner == owner)).mappings().first()
        return Preferences.model_validate(row) if row else Preferences()

    def update(self, owner: str, patch: PreferencePatch) -> Preferences:
        scope = preferences.c.owner == owner
        with self.engine.begin() as db:
            if patch.revision == 0:
                insert = pg_insert if db.dialect.name == "postgresql" else sqlite_insert
                db.execute(insert(preferences).values(owner=owner, **Preferences().model_dump())
                           .on_conflict_do_nothing(index_elements=[preferences.c.owner]))
            change = patch.model_dump(exclude={"revision"}, exclude_unset=True)
            result = db.execute(preferences.update()
                                .where(scope, preferences.c.revision == patch.revision)
                                .values(revision=patch.revision + 1, **change))
            if result.rowcount != 1:
                raise RevisionConflict
            row = db.execute(select(preferences).where(scope)).mappings().one()
            return Preferences.model_validate(row)
