from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

Key = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_-]{0,63}$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=512)]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class LocalizedText(Model):
    en: Text
    he: Text


class AgentInfo(Model):
    id: Key
    name: Text
    icon: Key
    image: Annotated[str, StringConstraints(
        max_length=65536, pattern=r"^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$",
    )] | None = None
    names: LocalizedText
    descriptions: LocalizedText
    capabilities: tuple[Key, ...]


class Registration(AgentInfo):
    route: str | None
    required_scopes: frozenset[str]


class Agent(AgentInfo):
    description: str
    available: bool
    endpoint: str | None


class CatalogResponse(Model):
    agents: tuple[Agent, ...]
