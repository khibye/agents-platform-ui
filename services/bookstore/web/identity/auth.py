import os
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import RedirectResponse

from services.shared.security.endpoints import trusted_endpoint

from services.shared.auth import issuer_url, validate_bearer

from ...settings import origin
from .sessions import BrowserSessions

router = APIRouter()
sessions = BrowserSessions()
CLIENT = "bookstore-web"


def cookie(response, name, value, age, path="/"):
    response.set_cookie(
        name,
        value,
        max_age=age,
        httponly=True,
        secure=origin().startswith("https://"),
        samesite="lax",
        path=path,
    )


def login(request):
    # These GET handlers only ever supply their own matched source-system path.
    binding, pending = sessions.begin(request.url.path)
    params = {
        "response_type": "code",
        "client_id": CLIENT,
        "state": pending.state,
        "redirect_uri": origin() + "/auth/callback",
        "code_challenge_method": "S256",
        "code_challenge": pending.challenge,
        "resource": "bookstore",
        "scope": "openid profile bookstore",
    }
    endpoint = trusted_endpoint(os.environ.get("TACT_AUTHORIZE_ENDPOINT", issuer_url() + "/authorize"))
    response = RedirectResponse(endpoint + "?" + urlencode(params), 302)
    cookie(response, "book_login_" + pending.state, binding, 300, "/auth/callback")
    return response


async def reader(request):
    token = sessions.lookup(request.cookies.get("book_session"))
    if token:
        try:
            return await validate_bearer("Bearer " + token, "bookstore", "bookstore")
        except HTTPException as exc:
            if exc.status_code != 401:
                raise
    return None


@router.get("/auth/callback", include_in_schema=False)
async def callback(
    request: Request,
    code: str = Query(max_length=2048),
    state: str = Query(pattern=r"^[\w-]{43}$"),
):
    binding_cookie = "book_login_" + state
    pending = sessions.redeem(request.cookies.get(binding_cookie), state)
    if pending is None:
        raise HTTPException(400, "This bookstore sign-in request has expired.")
    params = {
        "grant_type": "authorization_code",
        "code": code,
        "code_verifier": pending.verifier,
        "client_id": CLIENT,
        "redirect_uri": origin() + "/auth/callback",
    }
    try:
        async with httpx.AsyncClient(timeout=5, trust_env=False) as client:
            tokens = await client.post(
                trusted_endpoint(os.environ.get("TACT_TOKEN_ENDPOINT", issuer_url() + "/token")),
                data=params,
            )
        tokens.raise_for_status()
        token = tokens.json()["access_token"]
        await validate_bearer("Bearer " + token, "bookstore", "bookstore")
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise HTTPException(502, "Bookstore sign-in could not be completed.") from exc
    response = RedirectResponse(pending.destination, 303)
    response.delete_cookie(binding_cookie, path="/auth/callback")
    cookie(response, "book_session", sessions.create(token), 1800)
    return response
