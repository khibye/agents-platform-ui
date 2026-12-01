"""Provide TACT_TEST_POSTGRES_URL pointing to a dedicated test database to opt in."""
import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest

from services.workspace.storage.preferences.models import PreferencePatch
from services.workspace.storage.database import WorkspaceDatabase
from services.workspace.storage.preferences.repository import PreferenceRepository, RevisionConflict
from services.workspace.storage.schema import preferences


@pytest.mark.skipif(not os.getenv("TACT_TEST_POSTGRES_URL"), reason="Dedicated PostgreSQL database not configured")
def test_postgres_migration_persistence_and_concurrent_updates():
    url = os.environ["TACT_TEST_POSTGRES_URL"]
    instances = [WorkspaceDatabase(url), WorkspaceDatabase(url)]
    owner = f"integration-{uuid4()}"
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda db: db.migrate(), instances))

            def change(db):
                store = PreferenceRepository(db.engine)
                try:
                    return store.update(owner, PreferencePatch(language="he", revision=0)).revision
                except RevisionConflict:
                    return None

            assert set(pool.map(change, instances)) == {1, None}
        instances[0].close()
        assert PreferenceRepository(instances[1].engine).read(owner).language == "he"
    finally:
        try:
            with instances[1].engine.begin() as conn:
                conn.execute(preferences.delete().where(preferences.c.owner == owner))
        finally:
            for db in instances:
                db.close()
