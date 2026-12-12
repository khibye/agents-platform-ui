from typing import Annotated, Literal
from uuid import uuid4

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    JsonValue,
    StringConstraints,
    model_validator,
)

Id = Annotated[str, StringConstraints(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_-]+$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=32000)]
Locale = Literal["en", "he"]


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: Id


class Message(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: Text


class Completion(Command):
    request_id: Id = Field(default_factory=lambda: str(uuid4()))
    model: Literal["bookstore"]
    messages: list[Message] = Field(min_length=1, max_length=100)
    stream: Literal[True]
    thread_id: Id = Field(default_factory=lambda: str(uuid4()))
    locale: Locale = "en"


class ReservationArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    book_id: Id
    branch_id: Id
    quantity: int = Field(ge=1, le=20, strict=True)


class EditedAction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Id
    args: dict[str, JsonValue]


class Decision(BaseModel):
    type: Literal["approve", "edit", "reject"]
    edited_action: EditedAction | None = None

    @model_validator(mode="after")
    def check_edited_arguments(self):
        if (self.type == "edit") != (self.edited_action is not None):
            raise ValueError("Provide edited arguments only for an edit decision")
        return self


class Control(Command):
    action: Literal["stop", "continue", "steer", "resume"]
    run_id: Id
    # Omit absent preconditions from historical idempotency fingerprints.
    expected_run_version: int | None = Field(
        default=None, ge=0, strict=True, exclude_if=lambda value: value is None
    )
    expected_queue_revision: int | None = Field(
        default=None, ge=0, strict=True, exclude_if=lambda value: value is None
    )
    text: Text | None = None
    queue_id: Id | None = None
    interrupt_id: Id | None = None
    revision: int | None = Field(default=None, ge=0)
    decisions: list[Decision] | None = Field(default=None, min_length=1)


class MessageEdit(Command):
    text: Text
    expected_revision: int = Field(ge=0, strict=True)
    run_id: Id
    expected_run_version: int = Field(ge=0, strict=True)
    locale: Locale = "en"


class QueueChange(Command):
    action: Literal["add", "remove", "move", "edit", "save", "cancel", "pause", "resume"]
    revision: int = Field(ge=0)
    id: Id | None = None
    text: Text | None = None
    index: int | None = Field(default=None, ge=0)
    locale: Locale = "en"


class Evidence(BaseModel):
    title: str
    link: HttpUrl
    confidence_score: float = Field(ge=0, le=1)


class Section(BaseModel):
    order: int
    content: str
    evidences: list[Evidence]


class Unresolved(BaseModel):
    point: str
    why_it_matters: str


class Answer(BaseModel):
    sections: list[Section]
    unresolved: list[Unresolved] = Field(description=(
        "Only requested work requiring another system. A declined or failed tool action "
        "belongs in the answer sections. Use an empty list when no cross-system work remains."
    ))
