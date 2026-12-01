from concurrent.futures import ThreadPoolExecutor

import pytest

from services.workspace.storage.preferences.models import PreferencePatch
from services.workspace.storage.database import WorkspaceDatabase
from services.workspace.storage.preferences.repository import PreferenceRepository, RevisionConflict


@pytest.fixture
def store(tmp_path):
    db = WorkspaceDatabase(f"sqlite:///{tmp_path}/workspace.db")
    db.migrate()
    yield PreferenceRepository(db.engine)
    db.close()


def test_defaults_and_partial_changes_are_isolated(store):
    assert store.read("alice").model_dump() == {"appearance": "light", "language": "en", "revision": 0}
    saved = store.update("alice", PreferencePatch(revision=0, appearance="dark"))
    assert saved.revision == 1
    saved = store.update("alice", PreferencePatch(revision=1, language="he"))
    assert saved.appearance == "dark"
    assert store.read("alice") == saved
    assert store.read("bob").language == "en"
    with pytest.raises(RevisionConflict):
        store.update("alice", PreferencePatch(revision=0, appearance="light"))


def test_concurrent_changes_have_one_winner(store):
    def write(language):
        try:
            return store.update("one", PreferencePatch(revision=0, language=language)).revision
        except RevisionConflict:
            return None

    with ThreadPoolExecutor(max_workers=2) as pool:
        values = list(pool.map(write, ["en", "he"]))
    assert set(values) == {1, None}


@pytest.mark.parametrize("payload", [
    {"revision": 0}, {"revision": -1, "appearance": "dark"},
    {"revision": 0, "language": None}, {"revision": 0, "language": "fr"},
    {"revision": 0, "language": "en", "owner": "someone"},
])
def test_preference_validation(payload):
    with pytest.raises(ValueError):
        PreferencePatch(**payload)
