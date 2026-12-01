import time

import jwt
import pytest

from services.identity.tokens.signing import TokenSigner
from services.shared.auth import decode_principal
from services.shared.security.endpoints import trusted_endpoint


@pytest.mark.parametrize("url", [
    "http://identity.example.org/token", "https://secret@identity.example.org",
    "file:///tmp/issuer", "https://identity.example.org/#other",
    "https://identity.example.org/token?secret=bad", "http://localhost:99999",
])
def test_rejects_unsafe_credential_destinations(url):
    with pytest.raises(ValueError):
        trusted_endpoint(url)


@pytest.mark.parametrize("url", ["http://127.0.0.1:7777", "http://[::1]:7777", "https://adfs.example.org/adfs/token"])
def test_accepts_private_dev_and_https_endpoints(url):
    assert trusted_endpoint(url) == url


def test_redirect_origin_requires_bare_origin():
    with pytest.raises(ValueError):
        trusted_endpoint("https://client.example.org/extra", origin=True)


@pytest.mark.parametrize("changes", [{"sub": ""}, {"sub": " "}, {"scope": ["workspace"]}, {"aud": ["tact-platform", "another-api"]}])
def test_rejects_ambiguous_or_malformed_identity_claims(changes, tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    signer = TokenSigner()
    now = int(time.time())
    claims = dict(sub="account", upn="charlie", scope="workspace", aud="tact-platform",
                  iss="http://localhost:8100", iat=now, exp=now + 60) | changes
    token = jwt.encode(claims, signer.key, algorithm="RS256")
    with pytest.raises(jwt.InvalidTokenError):
        decode_principal(token, signer.public, "tact-platform", "workspace")


@pytest.mark.asyncio
async def test_issuer_outage_coalesces_retries(monkeypatch):
    import httpx
    from services.shared import auth

    times = iter([0, 0, 1, 4])
    monkeypatch.setattr(auth, "monotonic", lambda: next(times))
    calls = []

    async def unavailable(client, url):
        calls.append(url)
        raise httpx.ConnectError("temporarily unavailable")

    monkeypatch.setattr(httpx.AsyncClient, "get", unavailable)
    keys = auth.SigningKeys()
    for _ in range(4):
        with pytest.raises(auth.KeySetUnavailable):
            await keys.get("configured-key")
    assert len(calls) == 2
