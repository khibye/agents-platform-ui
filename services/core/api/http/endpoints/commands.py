from services.core.api.contracts import Completion, Control, Id, QueueChange
from services.core.api.http.stream import stream
from services.core.store.commands.controls import control
from services.core.store.commands.queue import change
from services.core.store.runs.lifecycle import command, start
from services.core.store.threads.snapshot import Threads


def register_commands(router, runtime, access, User):
    store = runtime.store

    @router.post("/chat/completions")
    async def completions(body: Completion, user: User):
        access.require(user, body.model)
        with store.write() as db:
            run_id = command(
                db, user.subject, body.thread_id, body, lambda: start(db, user.subject, body)
            )
        runtime.schedule(run_id, user)
        return stream(store, body.thread_id, run_id, user.subject, 0)

    def mutate(user, thread_id, body, operation):
        access.require(user)
        with store.write() as db:
            run_id = command(
                db,
                user.subject,
                thread_id,
                body,
                lambda: operation(db, user.subject, thread_id, body),
            )
            snapshot = Threads.snapshot(db, user.subject, thread_id)
        runtime.schedule(run_id, user)
        return snapshot

    @router.post("/threads/{thread_id}/control")
    async def controls(thread_id: Id, body: Control, user: User):
        return mutate(user, thread_id, body, control)

    @router.post("/threads/{thread_id}/queue")
    async def queue(thread_id: Id, body: QueueChange, user: User):
        return mutate(user, thread_id, body, change)

