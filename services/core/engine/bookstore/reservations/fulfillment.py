"""Resume a single tool call, then continue gathering evidence for the user's turn."""

from services.core.store.editing.safety import dangerous_call

from ..lookup.report import LookupReport
from ..lookup.sections import answer
from .decision.outcome import rejection, with_findings
from .decision.receipt import ReservationReceipt


class ReservationFlow:
    def __init__(self, gateway, checkpoints):
        self.gateway = gateway
        self.checkpoints = checkpoints
        self.report = LookupReport(gateway)

    async def apply(self, run, state, user, copy, progress):
        if state["stage"] == "rejected":
            state = rejection(state, user.name, copy)
        if state["stage"] == "authorized":
            await progress(run, copy("applying_reservation"))
            state = {**state, "stage": "approved"}
            self.checkpoints.save(run, state)
        if state["stage"] == "approved":
            state = await self.reserve(run, state, user.token, copy)
        if state["stage"] == "saved":
            state = await self.verify_receipt(run, state, user.token, copy)
        await progress(run, copy("checking_after_decision"))
        args = state["interrupt"]["action_requests"][0]["args"]
        findings = await self.report.build(args["book_id"], args["branch_id"], copy, user.token)
        await progress(run, copy("preparing_findings"))
        return {**state, "result": with_findings(state, findings)}

    async def reserve(self, run, state, token, copy):
        pending = state["interrupt"]
        args = {
            **pending["action_requests"][0]["args"],
            "request_id": pending.get("operation_id", run["id"]),
        }
        receipt = await dangerous_call("reserve_book", self.gateway, args, token)
        if receipt == {"status": "insufficient_stock"}:
            saved = {**state, "stage": "reporting", "tool_outcome": answer(copy("stock_changed"))}
        else:
            saved = {**state, "stage": "saved", "receipt": ReservationReceipt.confirm(receipt, args)}
        self.checkpoints.save(run, saved)
        return saved

    async def verify_receipt(self, run, state, token, copy):
        receipt = state["receipt"]
        evidence = await self.gateway.call(
            "reservation_evidence", {"reservation_id": receipt["id"]}, token
        )
        text = copy(
            "reserved",
            quantity=receipt["quantity"],
            title=receipt["title"],
            branch=receipt["branch_name"],
        )
        reporting = {**state, "stage": "reporting", "tool_outcome": answer(text, [evidence])}
        self.checkpoints.save(run, reporting)
        return reporting
