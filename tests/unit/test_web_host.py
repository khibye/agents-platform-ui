from pathlib import Path

import pytest
from starlette.testclient import TestClient


@pytest.fixture
def host(tmp_path: Path):
    from services.web.host import static_app

    (tmp_path / "assets").mkdir()
    (tmp_path / "assets/app-hash.js").write_text("export {}")
    (tmp_path / "index.html").write_text("<!doctype html><title>Tact</title>")
    with TestClient(static_app(tmp_path)) as client:
        yield client


def test_pages_and_oidc_callback_are_revalidated(host):
    for route in ("/", "/auth/callback", "/signed-out"):
        response = host.get(route)
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert "frame-ancestors 'none'" in response.headers["content-security-policy"]
        assert "script-src 'self'" in response.headers["content-security-policy"]


def test_assets_are_immutable_and_unknown_files_are_missing(host):
    assert "immutable" in host.get("/assets/app-hash.js").headers["cache-control"]
    assert host.get("/assets/missing.js").status_code == 404
    assert host.get("/.env").status_code == 404


def test_callback_does_not_forward_its_url(host):
    assert host.get("/auth/callback?code=test").headers["referrer-policy"] == "no-referrer"


@pytest.mark.parametrize("origin", ["http://public.example", "https://host:wrong", "https://host/path"])
def test_csp_rejects_insecure_or_malformed_origins(monkeypatch, origin):
    from services.web.host import content_policy

    monkeypatch.setenv("TACT_BROWSER_CONNECT_ORIGINS", origin)
    with pytest.raises(ValueError):
        content_policy()
