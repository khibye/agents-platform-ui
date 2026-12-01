from typing import Annotated

from fastapi import Path
from pydantic import BaseModel, ConfigDict, Field

RecordId = Annotated[str, Path(pattern=r"^[a-z0-9-]{1,64}$")]


class ReservationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    book_id: str = Field(pattern=r"^[a-z0-9-]{1,64}$")
    branch_id: str = Field(pattern=r"^[a-z0-9-]{1,64}$")
    quantity: int = Field(ge=1, le=100, strict=True)
    request_id: str = Field(min_length=1, max_length=128)
