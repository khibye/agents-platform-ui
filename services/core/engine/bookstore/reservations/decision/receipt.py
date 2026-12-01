"""Confirm the write acknowledgement identifies the operation reviewed by the user."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, ValidationError

from services.core.api.contracts import Id, Text
from ...gateway import ToolFailure


class ReservationReceipt(BaseModel):
    model_config = ConfigDict(strict=True)
    id: Id
    book_id: Id
    branch_id: Id
    title: Text
    branch_name: Text
    quantity: int
    status: Literal["reserved"]

    @classmethod
    def confirm(cls, payload, requested):
        try:
            receipt = cls.model_validate(payload)
        except ValidationError as error:
            raise ToolFailure("Unrecognized reservation acknowledgement") from error
        fields = ("book_id", "branch_id", "quantity")
        if any(getattr(receipt, key) != requested[key] for key in fields):
            raise ToolFailure("Reservation acknowledgement does not match the approved action")
        return receipt.model_dump()
