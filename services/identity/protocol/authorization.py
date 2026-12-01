import re
import secrets
import jwt
from urllib.parse import urlencode

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, RedirectResponse

from services.identity.protocol.config import clients
from services.identity.tokens.signing import mock_subject
from services.identity.storage.grants import digest
from services.shared.auth import issuer_url

router = APIRouter()
COOKIE = "tact_mock_sso"


def error(kind: str, status: int = 400):
    return JSONResponse({"error": kind}, status_code=status, headers={"Cache-Control": "no-store"})


@router.get("/authorize")
def authorize(request: Request):
    params = request.query_params
    client = clients().get(params.get("client_id", ""))
    scopes = set(params.get("scope", "").split())
    state, nonce, challenge = (params.get(key, "") for key in ("state", "nonce", "code_challenge"))
    if not client or params.get("redirect_uri") != client.callback:
        return error("invalid_client")
    if (
        params.get("response_type") != "code"
        or params.get("code_challenge_method") != "S256"
        or not re.fullmatch(r"[A-Za-z0-9_-]{43}", challenge)
        or not 1 <= len(state) <= 1024
        or len(nonce) > 512
    ):
        return error("invalid_request")
    if (
        not {"openid", client.permission}
        <= scopes
        <= {"openid", "profile", "offline_access", client.permission}
    ):
        return error("invalid_scope")
    if params.get("resource", client.audience) != client.audience:
        return error("invalid_target")
    sid = request.app.state.grants.session(
        request.cookies.get(COOKIE), mock_subject(), params.get("prompt") != "none"
    )
    if sid is None:
        return RedirectResponse(
            client.callback + "?" + urlencode({"state": state, "error": "login_required"}), 302
        )
    code = request.app.state.grants.create_code(
        sid, client.client_id, " ".join(sorted(scopes)), nonce, challenge
    )
    response = RedirectResponse(
        client.callback + "?" + urlencode({"code": code, "state": state}), 302
    )
    response.set_cookie(
        COOKIE,
        sid,
        max_age=28800,
        httponly=True,
        secure=issuer_url().startswith("https:"),
        samesite="lax",
    )
    return response


@router.get("/logout")
def logout(request: Request):
    params = request.query_params
    redirect = params.get("post_logout_redirect_uri")
    cookie = request.cookies.get(COOKIE)
    try:
        claims = jwt.decode(
            params.get("id_token_hint", ""),
            request.app.state.signer.public,
            algorithms=["RS256"],
            issuer=issuer_url(),
            audience=list(clients()),
            options={"verify_exp": False, "require": ["exp", "sid", "iat", "sub"]},
        )
    except jwt.InvalidTokenError:
        return error("invalid_request")
    client = clients().get(claims["aud"])
    if not client or (redirect and redirect != client.origin + "/"):
        return error("invalid_request")
    if cookie and not secrets.compare_digest(claims["sid"], digest(cookie)):
        return error("invalid_request")
    request.app.state.grants.logout(cookie)
    state = params.get("state")
    response = (
        RedirectResponse(redirect + ("?" + urlencode({"state": state}) if state else ""), 302)
        if redirect
        else JSONResponse({"signed_out": True})
    )
    response.delete_cookie(COOKIE)
    return response
