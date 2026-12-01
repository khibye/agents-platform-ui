from .sections import result, section


class LookupReport:
    def __init__(self, gateway):
        self.gateway = gateway

    async def build(self, book_id, branch_id, copy, token):
        book = await self.gateway.call("get_book", {"book_id": book_id}, token)
        stock = await self.stock_at(book, branch_id, token)
        return await self.describe(book, branch_id, stock, copy, token)

    async def stock_at(self, book, branch_id, token):
        if not any(branch["id"] == branch_id for branch in book["branches"]):
            return None
        args = {"book_id": book["id"], "branch_id": branch_id}
        return await self.gateway.call("get_inventory", args, token)

    async def describe(self, book, branch_id, stock, copy, token, insufficient=False):
        source = await self.gateway.call("book_evidence", {"book_id": book["id"]}, token)
        if stock is None:
            first = section(
                1, copy("lookup_unlisted", title=book["title"], branch=branch_id), [source]
            )
        else:
            args = {"book_id": book["id"], "branch_id": branch_id}
            citation = await self.gateway.call("inventory_evidence", args, token)
            note = copy(
                "stock",
                title=book["title"],
                quantity=stock["available"],
                branch=stock["branch_name"],
            )
            if insufficient:
                note += " " + copy("insufficient_stock")
            first = section(1, note, [citation])

        details = section(2, copy("lookup_edition", **book), [source])
        others = [b for b in book["branches"] if b["id"] != branch_id]
        alternatives = await self.alternatives(book["id"], others, copy, token)
        return result([first, details, *alternatives])

    async def alternatives(self, book_id, branches, copy, token):
        if not branches:
            return []
        facts, sources = [], []
        for branch in branches:
            args = {"book_id": book_id, "branch_id": branch["id"]}
            stock = await self.gateway.call("get_inventory", args, token)
            facts.append(
                copy("lookup_branch", branch=stock["branch_name"], quantity=stock["available"])
            )
            sources.append(await self.gateway.call("inventory_evidence", args, token))
        return [section(3, copy("lookup_elsewhere", branches=" · ".join(facts)), sources)]
