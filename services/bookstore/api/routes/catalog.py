from typing import Annotated

from fastapi import APIRouter, Depends, Query

from services.shared.auth import Principal, principal_dependency

from ...settings import bookstore
from ..model import RecordId, ReservationRequest

user = principal_dependency("bookstore", "bookstore")
Reader = Annotated[Principal, Depends(user)]
router = APIRouter(prefix="/api", dependencies=[Depends(user)])


def tool(name: str, *, evidence: bool = False, dangerous: bool = False):
    policy = {
        "timeout": 5,
        "max_calls_per_run": 1 if dangerous else 8,
        "evidence": evidence,
        "dangerous": dangerous,
    }
    return {"operation_id": name, "openapi_extra": {"x-bookstore-tool": policy}}


@router.get("/books", **tool("search_books"))
def search_books(query: Annotated[str, Query(max_length=200)] = "") -> dict:
    """Find books by title or author."""
    return {"books": bookstore().books(query)}


@router.get("/books/{book_id}", **tool("get_book"))
def get_book(book_id: RecordId) -> dict:
    """Read bibliographic details and participating branches."""
    return bookstore().book(book_id)


@router.get("/inventory/{branch_id}/{book_id}", **tool("get_inventory"))
def get_inventory(book_id: RecordId, branch_id: RecordId) -> dict:
    """Read current availability of a specific book at a branch."""
    return bookstore().inventory(book_id, branch_id)


@router.post("/reservations", **tool("reserve_book", dangerous=True))
def reserve_book(body: ReservationRequest, principal: Reader) -> dict:
    """Reserve available copies after approval with a stable request ID."""
    return bookstore().reserve(principal.subject, **body.model_dump())


@router.get("/reservations/{reservation_id}", **tool("get_reservation"))
def get_reservation(reservation_id: RecordId, principal: Reader) -> dict:
    """Read a reservation owned by the authenticated reader."""
    return bookstore().reservation(principal.subject, reservation_id)
