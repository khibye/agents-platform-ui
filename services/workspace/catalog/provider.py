from pathlib import Path
from urllib.parse import urlsplit

from pydantic import TypeAdapter

from .models import Agent, CatalogResponse, Registration


def resolve_endpoint(origin: str, route: str | None) -> str | None:
    if route is None:
        return None
    if route.startswith("//") or "\\" in route or any(char.isspace() for char in route):
        raise ValueError("Invalid agent endpoint.")
    url = origin.rstrip("/") + route if route.startswith("/") else route
    parsed = urlsplit(url)
    local_http = parsed.scheme == "http" and parsed.hostname in {"localhost", "127.0.0.1", "::1"}
    if not (parsed.scheme == "https" or local_http) or not parsed.hostname:
        raise ValueError("Agent endpoints require HTTPS or loopback HTTP.")
    if parsed.username is not None or parsed.password is not None or parsed.query or parsed.fragment:
        raise ValueError("Agent endpoints cannot contain credentials, query, or fragment.")
    return url


class AgentCatalog:
    def __init__(self, path: Path, core_origin: str):
        registrations = TypeAdapter(tuple[Registration, ...]).validate_json(path.read_bytes())
        if len({entry.id for entry in registrations}) != len(registrations):
            raise ValueError("Agent IDs must be unique.")
        self._entries = tuple(
            (self._agent(entry, core_origin), entry.required_scopes) for entry in registrations
        )

    @staticmethod
    def _agent(entry: Registration, core_origin: str) -> Agent:
        endpoint = resolve_endpoint(core_origin, entry.route)
        return Agent(
            **entry.model_dump(exclude={"route", "required_scopes"}),
            description=entry.descriptions.en, available=endpoint is not None, endpoint=endpoint,
        )

    def list_for(self, scopes: frozenset[str]) -> CatalogResponse:
        return CatalogResponse(agents=tuple(agent for agent, needed in self._entries if needed <= scopes))
