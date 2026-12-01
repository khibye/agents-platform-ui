from fastapi import APIRouter, Request

from ..api.model import RecordId
from .identity.auth import login, reader
from .source_api import read
from .views import details, e, link, page

router = APIRouter(include_in_schema=False)


@router.get("/")
async def catalog(request: Request):
    user = await reader(request)
    if not user:
        return login(request)
    books = "".join(
        "<li>"
        + link("/books/" + b["id"], b["title"])
        + "<span>"
        + e(b["author"])
        + "</span></li>"
        for b in (await read("/books", user.token))["books"]
    )
    return page("Catalog", "Books", "<ul>" + books + "</ul>", user.upn)


@router.get("/books/{book_id}")
async def book(request: Request, book_id: RecordId):
    user = await reader(request)
    if not user:
        return login(request)
    book = await read("/books/" + book_id, user.token)
    branches = "".join(
        "<li>"
        + link(f"/inventory/{b['id']}/{book_id}", b["name"] + " branch")
        + "</li>"
        for b in book["branches"]
    )
    return page(
        "Catalog",
        book["title"],
        details([("Author", book["author"]), ("Edition", book["edition"])])
        + "<h2>Branch inventory</h2><ul>"
        + branches
        + "</ul>",
        user.upn,
    )


@router.get("/inventory/{branch_id}/{book_id}")
async def inventory(request: Request, branch_id: RecordId, book_id: RecordId):
    user = await reader(request)
    if not user:
        return login(request)
    record = await read(f"/inventory/{branch_id}/{book_id}", user.token)
    return page(
        "Inventory / " + record["branch_name"] + " branch",
        record["title"],
        "<p>"
        + e(record["author"])
        + "</p>"
        + details(
            [
                ("Edition", record["edition"]),
                ("Branch", record["branch_name"]),
                ("Available", f"{record['available']} copies"),
            ]
        )
        + link("/books/" + book_id, "Book details"),
        user.upn,
    )


@router.get("/reservations/{reservation_id}")
async def receipt(request: Request, reservation_id: RecordId):
    user = await reader(request)
    if not user:
        return login(request)
    record = await read("/reservations/" + reservation_id, user.token)
    return page(
        "Reservations",
        record["title"],
        details(
            [
                ("Status", "Reserved"),
                ("Quantity", record["quantity"]),
                ("Pickup branch", record["branch_name"]),
                ("Reservation", record["id"]),
            ]
        ),
        user.upn,
    )
