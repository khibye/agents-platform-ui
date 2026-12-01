import re

from services.core.engine.locales.copy import Copy

from .lookup.report import LookupReport
from .lookup.sections import answer, result, section
from .requests.scope import split_request
from .requests.selection import select_request
from .reservations.amount import LIMIT, requested_amount
from .reservations.proposal import interrupt


class Planner:
    def __init__(self, gateway):
        self.gateway = gateway
        self.lookup = LookupReport(gateway)

    async def plan(self, run, token, prior):
        copy = Copy(run["locale"])
        clauses, remaining = split_request(run["prompt"], copy)
        if not clauses:
            return {"result": result([], remaining)}
        books = (await self.gateway.call("search_books", {}, token))["books"]
        request = select_request(books, clauses, prior)
        if request is None:
            plan = {"result": answer(copy("clarify_target"))}
        elif request.book:
            plan = await self.title_request(request, copy, token)
        else:
            plan = {"result": await self.catalog_request(books, request.text, copy, token)}
        if "interrupt" in plan:
            return {**plan, "remaining_requests": remaining}
        return {**plan, "result": {**plan["result"], "unresolved": remaining}}

    async def title_request(self, request, copy, token):
        book, branch, reserve = request.book, request.branch, request.reserve
        quantity = requested_amount(request.text) if reserve else None
        if reserve and quantity is None:
            return {"result": answer(copy("clarify_quantity", limit=LIMIT))}
        args = {"book_id": book["id"], "branch_id": branch}
        detail = await self.gateway.call("get_book", {"book_id": book["id"]}, token)
        stock = await self.lookup.stock_at(detail, branch, token)
        if reserve and stock and quantity <= stock["available"]:
            pending = interrupt(
                {**args, "quantity": quantity},
                stock["available"],
                book["title"],
                stock["branch_name"],
                copy,
            )
            return {"interrupt": pending, "stage": "review"}
        report = await self.lookup.describe(
            detail, branch, stock, copy, token, insufficient=reserve
        )
        return {"result": report, "reference": args}

    async def catalog_request(self, books, prompt, copy, token):
        by_author = [b for b in books if b["author"].casefold() in prompt.casefold()]
        if not by_author and not re.search(
            r"קטלוג|ספרים|\b(catalog|list|books|author)\b", prompt, re.IGNORECASE
        ):
            return answer(copy("which_book"))
        rows = []
        for index, book in enumerate((by_author or books)[:8], start=1):
            citation = await self.gateway.call("book_evidence", {"book_id": book["id"]}, token)
            rows.append(section(index, copy("lookup_edition", **book), [citation]))
        return result(rows) if rows else answer(copy("empty_catalog"))
