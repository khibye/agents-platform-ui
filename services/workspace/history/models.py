from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

FolderId = Annotated[str, StringConstraints(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_-]+$")]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2048)]


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, strict=True)


class BookmarkChange(Contract):
    key: Annotated[str, StringConstraints(min_length=1, max_length=128)]
    active: bool


class MetadataPatch(Contract):
    revision: int = Field(ge=0)
    title: Title | None = None
    archived: bool | None = None
    bookmark: BookmarkChange | None = None
    folder_id: FolderId | None = None

    @model_validator(mode="after")
    def require_change(self):
        changes = self.model_fields_set - {"revision"}
        if not changes or any(getattr(self, field) is None for field in changes - {"folder_id"}):
            raise ValueError("Supply a title, archive, bookmark, or folder change.")
        return self


class Metadata(Contract):
    id: str
    title: str
    archived: bool
    bookmarks: list[str]
    metadataRevision: int
    folder_id: FolderId | None
