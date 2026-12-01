import pytest
from fastapi.testclient import TestClient

from services.bookstore.api.routes.catalog import user
from services.bookstore.app import app
from services.bookstore.settings import bookstore
from services.shared.auth import Principal


@pytest.fixture
def api(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    bookstore.cache_clear()
    app.dependency_overrides[user] = lambda: Principal(
        "reader", "reader", "Reader", "test"
    )
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
    bookstore.cache_clear()


def test_real_catalog_and_sources(api):
    assert len(api.get("/api/books").json()["books"]) == 3
    assert api.get("/api/books/piranesi").json()["branches"][0]["id"] == "central"
    assert api.get("/api/inventory/central/piranesi").json()["available"] == 4
    for suffix in ["books/piranesi", "inventory/central/piranesi"]:
        evidence = api.get("/api/evidence/" + suffix).json()
        assert evidence["link"].endswith("/" + suffix)
        redirect = api.get("/" + suffix, follow_redirects=False)
        assert (
            redirect.status_code == 302
            and "/authorize?" in redirect.headers["location"]
        )
    assert api.get("/api/evidence/books/missing").status_code == 404


def test_reservation_and_evidence(api):
    args = {
        "book_id": "piranesi",
        "branch_id": "central",
        "quantity": 1,
        "request_id": "approved",
    }
    assert (
        api.post("/api/reservations", json={**args, "quantity": 0}).status_code == 422
    )
    rid = api.post("/api/reservations", json=args).json()["id"]
    assert api.get("/api/reservations/" + rid).json()["quantity"] == 1
    assert (
        api.get("/api/evidence/reservations/" + rid)
        .json()["link"]
        .endswith("/reservations/" + rid)
    )


def test_store_requires_own_bearer():
    with TestClient(app) as client:
        assert client.get("/api/books").status_code == 401
        assert (
            client.get(
                "/auth/callback", params={"state": "A" * 43, "code": "bad"}
            ).status_code
            == 400
        )
