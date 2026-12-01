import pytest

from services.core.store.database import Database
from services.core.store.threads.snapshot import Threads


@pytest.fixture
def store(tmp_path):
    return Database(tmp_path / "core.sqlite3")


def test_new_repository_has_no_phantom_threads(store):
    with store.read() as db:
        assert Threads.list(db, "charlie") == []


def test_rolls_back_on_failure(store):
    with pytest.raises(RuntimeError), store.write() as db:
        db.execute(
            "INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) VALUES('u','id','title','bookstore',0,0)"
        )
        raise RuntimeError()
    with store.read() as db:
        assert Threads.list(db, "u") == []


def test_second_worker_cannot_recover_a_live_worker(store):
    with (
        store.worker_lease(),
        pytest.raises(RuntimeError, match="another Core worker"),
        store.worker_lease(),
    ):
        pytest.fail("both workers obtained the lease")
    with store.worker_lease():
        pass
