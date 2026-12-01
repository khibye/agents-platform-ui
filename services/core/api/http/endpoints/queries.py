from typing import Annotated, Literal

from fastapi import Header, Query
from services.core.api.contracts import Id
from services.core.store.threads.index import summaries
from services.core.store.threads.snapshot import Threads
from services.core.api.http.stream import stream


def register_queries(router, store, access, User):
    @router.get("/models")
    async def models(user: User):
        if not access.allows(user, "bookstore"):
            return {"object": "list", "data": []}
        return {
            "object": "list",
            "data": [{"id": "bookstore", "object": "model", "created": 0, "owned_by": "workspace"}],
        }

    @router.get("/threads")
    async def threads(
        user: User,
        view: Literal["full", "summary"] = "full",
        if_none_match: Annotated[str | None, Header()] = None,
    ):
        with store.read() as db:
            db.execute("BEGIN")
            if view == "summary":
                return summaries(db, user.subject, if_none_match)
            return {"threads": Threads.list(db, user.subject)}

    @router.get("/threads/{thread_id}")
    async def detail(thread_id: Id, user: User):
        with store.read() as db:
            db.execute("BEGIN")
            return Threads.snapshot(db, user.subject, thread_id)

    @router.get("/threads/{thread_id}/events")
    async def events(
        thread_id: Id,
        run_id: Id,
        user: User,
        after: Annotated[int | None, Query(ge=0)] = None,
        last_event_id: Annotated[int | None, Header(ge=0)] = None,
    ):
        cursor = after if after is not None else last_event_id or 0
        return stream(store, thread_id, run_id, user.subject, cursor)

