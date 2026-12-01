from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from services.bookstore.app import app
from services.bookstore.web import pages, source_api
from services.bookstore.web.identity import auth
from services.shared.auth import Principal

READER = Principal("reader", "Reader <test>", "Reader", "token")


async def valid(*_):
    return READER


@pytest.fixture
def signed_in(monkeypatch):
    def mock_client(*_, **kwargs):
        def exchange(request):
            assert request.url.path == "/token"
            return httpx.Response(200, json={"access_token": "delegated-source-token"})

        return original(transport=httpx.MockTransport(exchange))

    original = httpx.AsyncClient
    with TestClient(app, follow_redirects=False) as web:
        monkeypatch.setattr(auth.httpx, "AsyncClient", mock_client)
        monkeypatch.setattr(auth, "validate_bearer", valid)
        login = web.get("/inventory/central/piranesi")
        params = parse_qs(urlsplit(login.headers["location"]).query)
        assert params["scope"] == ["openid profile bookstore"]
        assert params["code_challenge_method"] == ["S256"]
        state = params["state"][0]
        callback = web.get("/auth/callback", params={"code": "example", "state": state})
        assert callback.status_code == 303
        assert callback.headers["location"] == "/inventory/central/piranesi"
        assert (
            web.get(
                "/auth/callback", params={"code": "again", "state": state}
            ).status_code
            == 400
        )
        yield web


def test_source_pages_and_expiry(signed_in, monkeypatch):
    async def source(path, token):
        assert token == READER.token
        data = {
            "/books": {
                "books": [
                    {"id": "piranesi", "title": "Piranesi", "author": "Susanna Clarke"}
                ]
            },
            "/books/piranesi": {
                "title": "Piranesi",
                "author": "Susanna Clarke",
                "edition": "Hardcover",
                "branches": [{"id": "central", "name": "Central"}],
            },
            "/inventory/central/piranesi": {
                "title": "Piranesi",
                "author": "Susanna Clarke",
                "edition": "Hardcover",
                "branch_name": "Central",
                "available": 4,
            },
            "/reservations/abc": {
                "title": "Piranesi",
                "quantity": 1,
                "branch_name": "Central",
                "id": "abc",
            },
        }
        return data[path]

    monkeypatch.setattr(pages, "read", source)
    for path, expected in [
        ("/", "/books/piranesi"),
        ("/books/piranesi", "/inventory/central/piranesi"),
        ("/inventory/central/piranesi", "4 copies"),
        ("/reservations/abc", "Reserved"),
    ]:
        page = signed_in.get(path)
        assert page.status_code == 200 and expected in page.text
        assert (
            "Reader &lt;test&gt;" in page.text
            and page.headers["Cache-Control"] == "private, no-store"
        )

    async def expired(*_):
        raise HTTPException(401)

    monkeypatch.setattr(auth, "validate_bearer", expired)
    assert signed_in.get("/").status_code == 302


@pytest.mark.parametrize("status,expected", [(200, None), (404, 404), (500, 502)])
async def test_api_reads_with_audience_token(monkeypatch, status, expected):
    factory = httpx.AsyncClient

    def get(*_, **kwargs):
        def respond(request):
            assert request.headers["Authorization"] == "Bearer source-access"
            assert request.url.path == "/api/books"
            return httpx.Response(status, json={"books": []})

        return factory(base_url="http://source", transport=httpx.MockTransport(respond))

    monkeypatch.setattr(source_api.httpx, "AsyncClient", get)
    if expected:
        with pytest.raises(HTTPException) as error:
            await source_api.read("/books", "source-access")
        assert error.value.status_code == expected
    else:
        assert await source_api.read("/books", "source-access") == {"books": []}
