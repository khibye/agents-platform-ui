import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from services.shared.auth import Principal
from services.workspace.app import create_app, workspace_user
from services.workspace.catalog.provider import AgentCatalog
from services.workspace.settings import Settings


def settings(tmp_path):
    return Settings(database_url=f"sqlite:///{tmp_path}/database.db")


def test_routes_require_identity_and_persist_across_restart(tmp_path):
    config = settings(tmp_path)
    app = create_app(config)
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        assert client.get("/v1/agents").status_code == 401
        app.dependency_overrides[workspace_user] = lambda: Principal("a", "charlie", "Charlie", "", frozenset({"workspace"}))
        catalog = client.get("/v1/agents").json()["agents"]
        assert [item["id"] for item in catalog] == ["bookstore", "mail", "analytics"]
        assert catalog[0]["names"] == {"en": "Bookstore", "he": "חנות הספרים"}
        assert catalog[0]["endpoint"].endswith("/v1/chat/completions")
        assert all(not item["available"] for item in catalog[1:])
        payload = {"language": "he", "revision": 0}
        assert client.patch("/v1/preferences", json=payload).status_code == 200
        assert client.patch("/v1/preferences", json=payload).status_code == 409
        assert client.get("/v1/preferences").headers["cache-control"] == "no-store"
        assert client.patch("/v1/preferences", json={"owner": "b", "revision": 1}).status_code == 422
    new_app = create_app(config)
    new_app.dependency_overrides.update(app.dependency_overrides)
    with TestClient(new_app) as client:
        assert client.get("/v1/preferences").json() == {"language": "he", "appearance": "light", "revision": 1}


def test_catalog_scopes_and_non_loopback_cleartext(tmp_path):
    data = json.loads(Settings().catalog_file.read_text())
    data[0]["required_scopes"] = ["retail"]
    path = tmp_path/"catalog.json"
    path.write_text(json.dumps(data))
    catalog = AgentCatalog(path, "https://internal.example")
    assert not any(a.id == "bookstore" for a in catalog.list_for(frozenset({"workspace"})).agents)
    allowed = catalog.list_for(frozenset({"workspace", "retail"}))
    assert allowed.agents[0].endpoint == "https://internal.example/v1/chat/completions"
    with pytest.raises(ValueError):
        AgentCatalog(path, "http://not-loopback.example")


def test_invalid_catalog_is_rejected(tmp_path):
    path = tmp_path/"catalog.json"
    data = json.loads(Settings().catalog_file.read_text())
    for lines in ([*data, data[0]], [{**data[0], "route": "//somewhere.example"}]):
        path.write_text(json.dumps(lines))
        with pytest.raises(ValueError):
            AgentCatalog(path, "http://localhost:8000")
