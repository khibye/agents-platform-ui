from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi import HTTPException

from services.bookstore.data.repository import Store


def test_catalog_and_stock(tmp_path):
    store = Store(tmp_path / "store.db")
    assert store.books("clarke")[0]["id"] == "piranesi"
    assert store.inventory("piranesi", "central")["available"] == 4
    with pytest.raises(HTTPException):
        store.inventory("piranesi", "unknown")


def test_retry_and_restart(tmp_path):
    path = tmp_path / "store.db"
    store = Store(path)

    def reserve(_):
        return store.reserve("alice", "piranesi", "central", 2, "approval-1")

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(reserve, range(4)))
    assert len({r["id"] for r in results}) == 1
    assert Store(path).inventory("piranesi", "central")["available"] == 2
    assert store.reservation("alice", results[0]["id"]) == results[0]
    with pytest.raises(HTTPException) as missing:
        store.reservation("bob", results[0]["id"])
    assert missing.value.status_code == 404
    with pytest.raises(HTTPException) as conflict:
        store.reserve("alice", "piranesi", "central", 1, "approval-1")
    assert conflict.value.status_code == 409
    with pytest.raises(HTTPException):
        store.reserve("alice", "piranesi", "central", 3, "approval-2")
    assert store.inventory("piranesi", "central")["available"] == 2


def test_declined_operation_is_stable_after_restock_and_restart(tmp_path):
    path = tmp_path / "store.db"
    store = Store(path)
    for stock in (0, 8):
        with store.connect() as db:
            db.execute("UPDATE stock SET available=? WHERE branch_id='central' AND book_id='piranesi'", (stock,))
        with pytest.raises(HTTPException) as declined:
            Store(path).reserve("reader", "piranesi", "central", 2, "same-approval")
        assert declined.value.detail == {"code": "insufficient_stock"}
        assert store.inventory("piranesi", "central")["available"] == stock
    with pytest.raises(HTTPException) as mismatch:
        store.reserve("reader", "piranesi", "central", 3, "same-approval")
    assert mismatch.value.status_code == 409
    assert mismatch.value.detail != declined.value.detail
    assert store.reserve("reader", "piranesi", "central", 2, "new-approval")["quantity"] == 2
