from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Language = Literal["en", "he"]
Appearance = Literal["light", "dark"]


class Preferences(BaseModel):
    model_config = ConfigDict(frozen=True)
    language: Language = "en"
    appearance: Appearance = "light"
    revision: int = 0


class PreferencePatch(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)
    language: Language | None = None
    appearance: Appearance | None = None
    revision: int = Field(ge=0)

    @model_validator(mode="after")
    def require_change(self):
        fields = self.model_fields_set - {"revision"}
        if not fields or any(getattr(self, key) is None for key in fields):
            raise ValueError("Supply a supported language or appearance.")
        return self
