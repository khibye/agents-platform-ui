"""Issuer-bound validation shared by protected APIs. Access tokens stay opaque in the UI."""

import asyncio
import os
from dataclasses import dataclass, field
from time import monotonic
from typing import Annotated

import httpx
import jwt
from fastapi import Header, HTTPException

from services.shared.local_secrets import service_gateway_secret as service_gateway_secret
from services.shared.security.endpoints import trusted_endpoint


@dataclass(frozen=True)
class Principal:
    subject: str
    upn: str
    name: str
    token: str = field(repr=False)
    scopes: frozenset[str] = frozenset()
    groups: frozenset[str] = frozenset()


def issuer_url() -> str:
    return trusted_endpoint(os.environ.get("TACT_ISSUER", "http://localhost:8100"))


class KeySetUnavailable(Exception):
    """The trusted issuer did not supply a usable set of signing keys."""


class SigningKeys:
    def __init__(self):
        self.keys = {}
        self.uri = None
        self.expires = 0
        self.retry_after = 0
        self.failed_uri = None
        self.failure_retry = 0
        self.lock = asyncio.Lock()

    async def get(self, kid: str):
        uri = trusted_endpoint(os.environ.get("TACT_JWKS_URI", f"{issuer_url()}/jwks"))
        async with self.lock:
            now = monotonic()
            missing = kid not in self.keys and now >= self.retry_after
            if self.uri != uri or self.expires <= now or missing:
                self.retry_after = now + 3
                if self.failed_uri == uri and now < self.failure_retry:
                    raise KeySetUnavailable()
                try:
                    keys = await self.fetch(uri)
                except (httpx.HTTPError, jwt.PyJWTError, ValueError, TypeError, KeyError, AttributeError) as exc:
                    self.failed_uri, self.failure_retry = uri, now + 3
                    raise KeySetUnavailable() from exc
                self.failed_uri = None
                self.keys, self.uri, self.expires = keys, uri, now + 60
            return self.keys[kid]

    @staticmethod
    async def fetch(uri: str) -> dict:
        async with httpx.AsyncClient(timeout=4, trust_env=False) as client:
            response = await client.get(uri)
        response.raise_for_status()
        keys = {
            item["kid"]: jwt.PyJWK(item).key
            for item in response.json()["keys"]
            if item.get("kty") == "RSA"
            and item.get("use", "sig") == "sig"
            and item.get("alg", "RS256") == "RS256"
        }
        if not keys:
            raise ValueError("The issuer returned no usable signing keys")
        return keys


_keys = SigningKeys()


def decode_principal(token: str, key, audience: str, scope: str) -> Principal:
    claims = jwt.decode(
        token,
        key,
        algorithms=["RS256"],
        issuer=issuer_url(),
        audience=audience,
        options={"require": ["sub", "iat", "exp", "aud", "iss"]},
    )
    scopes = claims.get("scope", claims.get("scp", ""))
    if not isinstance(scopes, str) or not claims["sub"].strip():
        raise jwt.InvalidTokenError("Invalid principal claims")
    if claims["aud"] != audience and claims["aud"] != [audience]:
        raise jwt.InvalidAudienceError("Expected one resource audience")
    scopes = frozenset(scopes.split())
    if scope not in scopes:
        raise HTTPException(403, detail="Insufficient permission")
    upn = claims.get("upn") or claims.get("preferred_username")
    if not isinstance(upn, str) or not upn.strip():
        raise jwt.InvalidTokenError("Missing account claim")
    group_claim = claims.get("groups", [])
    groups = frozenset(
        value.casefold() for value in group_claim if isinstance(value, str)
    ) if isinstance(group_claim, list) else frozenset()
    return Principal(claims["sub"], upn, str(claims.get("name") or upn), token, scopes, groups)


async def validate_bearer(
    authorization: str | None, audience="tact-platform", scope="workspace"
) -> Principal:
    scheme, _, token = (authorization or "").partition(" ")

    def unauthenticated():
        return HTTPException(
            401, "Invalid or expired access token", headers={"WWW-Authenticate": "Bearer"}
        )

    if scheme.lower() != "bearer" or not token or len(token) > 20000:
        raise unauthenticated()
    try:
        header = jwt.get_unverified_header(token)
        if header.get("alg") != "RS256":
            raise jwt.InvalidTokenError()
        key = await _keys.get(header["kid"])
        return decode_principal(token, key, audience, scope)
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError) as exc:
        raise unauthenticated() from exc
    except (httpx.HTTPError, KeySetUnavailable) as exc:
        raise HTTPException(503, "Identity provider unavailable") from exc


def principal_dependency(audience: str = "tact-platform", scope: str = "workspace"):
    async def authenticated(authorization: Annotated[str | None, Header()] = None) -> Principal:
        return await validate_bearer(authorization, audience, scope)

    return authenticated
