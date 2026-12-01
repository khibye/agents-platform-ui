from fastapi import APIRouter, Depends

from ...settings import bookstore, origin
from .catalog import Reader, tool, user
from ..model import RecordId

router = APIRouter(prefix="/api/evidence", dependencies=[Depends(user)])


@router.get("/books/{book_id}", **tool("book_evidence", evidence=True))
def book_evidence(book_id: RecordId) -> dict:
    """Return the authenticated source page for a book's title, author and edition."""
    book = bookstore().book(book_id)
    return {
        "title": f"{book['title']} · catalog record",
        "link": f"{origin()}/books/{book_id}",
    }


@router.get(
    "/inventory/{branch_id}/{book_id}", **tool("inventory_evidence", evidence=True)
)
def inventory_evidence(book_id: RecordId, branch_id: RecordId) -> dict:
    """Return the authenticated source page for a branch availability claim."""
    stock = bookstore().inventory(book_id, branch_id)
    return {
        "title": f"{stock['branch_name']} branch stock record",
        "link": f"{origin()}/inventory/{branch_id}/{book_id}",
    }


@router.get(
    "/reservations/{reservation_id}", **tool("reservation_evidence", evidence=True)
)
def reservation_evidence(reservation_id: RecordId, principal: Reader) -> dict:
    """Return the reader's authenticated reservation receipt."""
    record = bookstore().reservation(principal.subject, reservation_id)
    return {
        "title": f"{record['title']} · reservation receipt",
        "link": f"{origin()}/reservations/{reservation_id}",
    }
