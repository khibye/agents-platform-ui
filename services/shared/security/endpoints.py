"""Validate configured destinations before sending credentials or advertising redirects."""

from ipaddress import ip_address
from urllib.parse import urlsplit


def trusted_endpoint(value: str, *, origin: bool = False) -> str:
    url = urlsplit(value)
    host = url.hostname
    try:
        loopback = ip_address(host or "").is_loopback
    except ValueError:
        loopback = host == "localhost"
    if (
        not host
        or url.port == 0
        or url.username is not None
        or url.password is not None
        or "?" in value
        or "#" in value
        or "\\" in value
        or any(char.isspace() or ord(char) < 32 for char in value)
        or (origin and url.path not in ("", "/"))
        or (url.scheme != "https" and not (url.scheme == "http" and loopback))
    ):
        raise ValueError("Configure an HTTPS endpoint or a loopback development address.")
    return value.rstrip("/")
