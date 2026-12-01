from services.core.engine.bookstore.context import previous_prompts
from services.core.engine.bookstore.gateway import ToolGateway
from services.core.engine.bookstore.planner import Planner
from services.core.engine.bookstore.reservations.fulfillment import ReservationFlow
from services.core.engine.locales.copy import Copy
from services.core.engine.worker import ConversationWorker
from services.core.store.runs.checkpoints import Superseded


class Runtime(ConversationWorker):
    def __init__(self, store, gateway: ToolGateway, step=None, chunk=None):
        super().__init__(store, gateway, step, chunk)
        self.gateway = gateway
        self.reservations = ReservationFlow(gateway, self.checkpoints)
        self.planner = Planner(gateway)

    async def prepare(self, run, user, state):
        if state.get("engine") == "deep":
            self.checkpoints.fail(run, "Continue this run with the Deep Agent engine.")
            raise Superseded()
        copy = Copy(run["locale"])
        stage = state.get("stage")
        if stage in ("authorized", "approved", "saved", "rejected", "reporting"):
            return await self.reservations.apply(run, state, user, copy, self.progress)
        await self.progress(run, copy("reviewing"))
        await self.progress(run, copy("checking_catalog"))
        with self.store.read() as db:
            history = previous_prompts(db, run)
        plan = await self.planner.plan(run, user.token, history)
        if "interrupt" in plan:
            actor = {"name": user.name, "upn": user.upn}
            return {**plan, "interrupt": {**plan["interrupt"], "requested_by": actor}}
        return plan
