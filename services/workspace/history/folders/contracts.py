import unicodedata
from typing import Annotated

from pydantic import Field, StringConstraints, field_validator, model_validator

from ..models import Contract, FolderId

FolderName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class FolderFields(Contract):
    name: FolderName | None = None
    parent_id: FolderId | None = None

    @field_validator("name")
    @classmethod
    def printable(cls, value):
        if value is None or any(unicodedata.category(char) == "Cc" for char in value):
            raise ValueError("Supply a single-line folder name.")
        return value


class FolderCreate(FolderFields):
    name: FolderName


class FolderPatch(FolderFields):
    revision: int = Field(ge=0)

    @model_validator(mode="after")
    def require_change(self):
        if not self.model_fields_set.intersection({"name", "parent_id"}):
            raise ValueError("Supply a folder name or parent.")
        return self


class Folder(FolderCreate):
    id: FolderId
    revision: int


class FolderDeletePreview(Contract):
    scope: str
    folders: int
    chats: int


class FolderDeleteResult(Contract):
    deleted_chat_ids: list[str]
    deleted_folder_ids: list[FolderId]
