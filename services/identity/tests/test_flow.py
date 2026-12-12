import base64
import hashlib
import secrets
from urllib.parse import parse_qs, urlsplit

import jwt
import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def http(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    from services.identity.app import create_app

    with TestClient(create_app(), follow_redirects=False) as client:
        yield client


CALLBACK = "http://localhost:5173/auth/callback"


def authorize(http, **options):
    verifier = secrets.token_urlsafe(48)
    digest = hashlib.sha256(verifier.encode()).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
    params = dict(
        client_id="tact-web",
        redirect_uri=CALLBACK,
        response_type="code",
        scope="openid profile workspace offline_access",
        state="test-state",
        nonce="test-nonce",
        code_challenge=challenge,
        code_challenge_method="S256",
    )
    return http.get("/authorize", params=params | options), verifier


def auth_form(http):
    response, verifier = authorize(http)
    assert response.status_code == 302
    query = parse_qs(urlsplit(response.headers["location"]).query)
    assert query["state"] == ["test-state"]
    return dict(
        grant_type="authorization_code",
        client_id="tact-web",
        redirect_uri=CALLBACK,
        code=query["code"][0],
        code_verifier=verifier,
    )


def test_redirect_binding_pkce_and_replay(http):
    form = auth_form(http)
    assert http.post("/token", data=form | {"code_verifier": "x" * 64}).status_code == 400
    response = http.post("/token", data=form)
    assert response.status_code == 200
    keys = http.get("/jwks").json()["keys"]
    identity = jwt.decode(
        response.json()["id_token"],
        jwt.PyJWK(keys[0]).key,
        algorithms=["RS256"],
        audience="tact-web",
    )
    assert identity["upn"] == "charlie"
    assert identity["nonce"] == "test-nonce"
    assert http.post("/token", data=form).status_code == 400
    assert http.get("/.well-known/openid-configuration").json()["jwks_uri"].endswith("/jwks")


def test_refresh_rotation_and_logout(http):
    tokens = http.post("/token", data=auth_form(http)).json()
    refresh = dict(
        grant_type="refresh_token", client_id="tact-web", refresh_token=tokens["refresh_token"]
    )
    renewed = http.post("/token", data=refresh)
    assert renewed.status_code == 200
    assert renewed.json()["refresh_token"] != refresh["refresh_token"]
    assert (
        http.get(
            "/logout", params={"post_logout_redirect_uri": "http://localhost:5173/"}
        ).status_code
        == 400
    )
    assert (
        http.get(
            "/logout",
            params={
                "post_logout_redirect_uri": "http://localhost:5173/",
                "id_token_hint": tokens["id_token"],
            },
        ).status_code
        == 302
    )
    assert (
        http.post(
            "/token", data=refresh | {"refresh_token": renewed.json()["refresh_token"]}
        ).status_code
        == 400
    )


def test_reject_bad_redirect_client_scope_and_pkce(http):
    for invalid in (
        {"redirect_uri": "https://wrong.test/x"},
        {"code_challenge_method": "plain"},
        {"scope": "openid bookstore"},
        {"client_id": "attacker"},
        {"response_type": "token"},
    ):
        r, _ = authorize(http, **invalid)
        assert r.status_code == 400
        assert "location" not in r.headers


def test_obo_audience_and_actor(http):
    from services.shared.auth import service_gateway_secret

    access = http.post("/token", data=auth_form(http)).json()["access_token"]
    exchange = dict(
        grant_type="urn:ietf:params:oauth:grant-type:jwt-bearer",
        requested_token_use="on_behalf_of",
        resource="bookstore",
        client_id="tact-gateway",
        client_secret=service_gateway_secret(),
        assertion=access,
    )
    assert http.post("/token", data=exchange | {"client_secret": "wrong"}).status_code == 401
    r = http.post("/token", data=exchange)
    assert r.status_code == 200
    key = jwt.PyJWK(http.get("/jwks").json()["keys"][0]).key
    claims = jwt.decode(r.json()["access_token"], key, algorithms=["RS256"], audience="bookstore")
    assert claims["act"]["sub"] == "tact-gateway"
    assert claims["scope"] == "bookstore"
    assert (
        http.post("/token", data=exchange | {"assertion": r.json()["access_token"]}).status_code
        == 400
    )
    office = http.post("/token", data=exchange | {"resource": "office-directory"})
    assert office.status_code == 200
    office_token = office.json()["access_token"]
    delegated = jwt.decode(office_token, key, algorithms=["RS256"], audience="office-directory")
    assert delegated["sub"] == claims["sub"]
    assert delegated["act"]["sub"] == "tact-gateway"
    assert delegated["scope"] == "office-directory"
    with pytest.raises(jwt.InvalidAudienceError):
        jwt.decode(office_token, key, algorithms=["RS256"], audience="bookstore")


def test_source_app_receives_own_audience(http):
    response, verifier = authorize(
        http,
        client_id="bookstore-web",
        redirect_uri="http://localhost:5174/auth/callback",
        scope="openid profile bookstore",
    )
    code = parse_qs(urlsplit(response.headers["location"]).query)["code"][0]
    r = http.post(
        "/token",
        data=dict(
            grant_type="authorization_code",
            code=code,
            code_verifier=verifier,
            client_id="bookstore-web",
            redirect_uri="http://localhost:5174/auth/callback",
        ),
    )
    assert r.status_code == 200
    assert "refresh_token" not in r.json()


def test_refresh_replay_invalidates_replacement(http):
    first = http.post("/token", data=auth_form(http)).json()["refresh_token"]

    def exchange(value):
        return http.post(
            "/token",
            data={"grant_type": "refresh_token", "client_id": "tact-web", "refresh_token": value},
        )

    next_token = exchange(first).json()["refresh_token"]
    assert exchange(first).status_code == 400
    assert exchange(next_token).status_code == 400


def test_silent_session_and_allowlisted_post_logout_redirect(http):
    response, _ = authorize(http, prompt="none")
    assert parse_qs(urlsplit(response.headers["location"]).query)["error"] == ["login_required"]
    authorize(http)
    response, _ = authorize(http, prompt="none")
    assert "code" in parse_qs(urlsplit(response.headers["location"]).query)
    assert (
        http.get(
            "/logout", params={"post_logout_redirect_uri": "https://unregistered.test"}
        ).status_code
        == 400
    )
    hint = http.post("/token", data=auth_form(http)).json()["id_token"]
    response = http.get(
        "/logout",
        params={
            "post_logout_redirect_uri": "http://localhost:5173/",
            "state": "done",
            "id_token_hint": hint,
        },
    )
    assert response.headers["location"] == "http://localhost:5173/?state=done"


@pytest.mark.asyncio
async def test_protected_resource_validation(http, monkeypatch):
    from fastapi import HTTPException
    from services.shared.auth import SigningKeys, validate_bearer, principal_dependency

    token = http.post("/token", data=auth_form(http)).json()["access_token"]
    key = jwt.PyJWK(http.get("/jwks").json()["keys"][0]).key

    async def mock_key(_self, _kid):
        return key

    monkeypatch.setattr(SigningKeys, "get", mock_key)
    principal = await principal_dependency()(f"Bearer {token}")
    assert principal.upn == "charlie" and principal.scopes == {"workspace"}
    with pytest.raises(HTTPException) as denied:
        await validate_bearer("Bearer " + token, "tact-platform", "bookstore")
    assert denied.value.status_code == 403
    for header, audience in [
        (None, "tact-platform"),
        ("Bearer malformed", "tact-platform"),
        ("Bearer " + token, "bookstore"),
    ]:
        with pytest.raises(HTTPException) as invalid:
            await validate_bearer(header, audience)
        assert invalid.value.status_code == 401


@pytest.mark.asyncio
async def test_public_keys_refresh_on_rotation_and_back_off(http, monkeypatch):
    import httpx
    from services.shared import auth

    times = iter([0, 5, 5, 5]).__next__
    monkeypatch.setattr(auth, "monotonic", times, raising=False)
    valid = http.get("/jwks").json()["keys"][0]
    calls = []

    async def get(_self, url):
        calls.append(url)
        kid = "a" if len(calls) == 1 else "b"
        return httpx.Response(
            200, json={"keys": [valid | {"kid": kid}]}, request=httpx.Request("GET", url)
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    cache = auth.SigningKeys()
    await cache.get("a")
    await cache.get("b")
    for missing in ["c", "d"]:
        with pytest.raises(KeyError):
            await cache.get(missing)
    assert len(calls) == 2
