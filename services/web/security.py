import os
from services.shared.security.endpoints import trusted_endpoint

LOCAL_ORIGINS = "http://localhost:8000 http://localhost:8100 http://localhost:8101"


def validated_origin(source: str) -> str:
    if any(character in source for character in "';\"*"):
        raise ValueError("Expected an explicit CSP origin without wildcards or directives.")
    return trusted_endpoint(source, origin=True)


def content_policy() -> str:
    sources = os.getenv("TACT_BROWSER_CONNECT_ORIGINS", LOCAL_ORIGINS).split()
    return "; ".join((
        "default-src 'none'",
        "script-src 'self'",
        "font-src 'self' data:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "connect-src 'self' " + " ".join(map(validated_origin, sources)),
        "frame-ancestors 'none'",
        "base-uri 'none'",
        "form-action 'self'",
    ))
