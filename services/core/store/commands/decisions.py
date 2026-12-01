from fastapi import HTTPException
from pydantic import ValidationError
from services.core.api.contracts import ReservationArgs
from services.core.deep.runtime.review import apply_review
from services.core.engine.bookstore.reservations.decision.outcome import rejection
from services.core.engine.bookstore.reservations.proposal import display
from services.core.engine.locales.copy import Copy
from services.core.store.database import dump
from services.core.store.runs.lifecycle import conflict, event


def changed(db, run, status, state, kind, payload):
    db.execute(
        "UPDATE runs SET status=?,state=?,version=version+1,error=NULL WHERE id=?",
        (status, dump(state), run["id"]),
    )
    event(db, run["id"], kind, payload)


def revised_interrupt(pending, decision, locale):
    action = decision.edited_action
    if not action:
        raise HTTPException(422, "Edited arguments are required")
    source = pending["action_requests"][0]
    if action.name != source["name"]:
        raise HTTPException(422, "The revised tool must match the proposed tool")
    try:
        args = ReservationArgs.model_validate(action.args).model_dump()
    except ValidationError as exc:
        raise HTTPException(422, "Invalid reservation arguments") from exc
    if (
        any(args[k] != source["args"][k] for k in ("book_id", "branch_id"))
        or args["quantity"] > pending["max_quantity"]
    ):
        raise HTTPException(422, "Edit the quantity within the available stock")
    view = source["display"]
    rendered = display(
        args,
        pending["max_quantity"],
        view["book_title"],
        view["branch_name"],
        Copy(locale),
    )
    return {
        **pending,
        "revision": pending["revision"] + 1,
        "action_requests": [{**source, "args": args, "display": rendered}],
    }


def resume_after_review(db, run, updated, pending, choices):
    changed(db, run, "running", updated, "started", {})
    for action, choice in zip(pending["action_requests"], choices, strict=True):
        outcome = "rejected" if choice.type == "reject" else "approved"
        event(db, run["id"], "tool_decision", {"tool": action["name"], "outcome": outcome})


def resume(db, run, state, cmd):
    pending = state.get("interrupt")
    if run["status"] != "approval" or not pending or not cmd.decisions:
        conflict("Approval is no longer pending")
    if pending["id"] != cmd.interrupt_id or pending["revision"] != cmd.revision:
        conflict("The operation was revised. Review the current request.")
    if state.get("engine") == "deep":
        updated = apply_review(state, cmd.decisions)
        if updated["stage"] == "review":
            changed(db, run, "approval", updated, "interrupt", updated["interrupt"])
        else:
            resume_after_review(db, run, updated, pending, cmd.decisions)
        return
    if len(cmd.decisions) != 1:
        raise HTTPException(422, "A single decision is required")
    decision = cmd.decisions[0]
    if decision.type == "edit":
        updated = revised_interrupt(pending, decision, run["locale"])
        changed(db, run, "approval", {**state, "interrupt": updated}, "interrupt", updated)
    else:
        if decision.type == "approve":
            updated = {**state, "stage": "authorized", "decision": "approved"}
        else:
            updated = rejection(
                {**state, "stage": "rejected", "decision": "rejected"},
                run["owner"],
                Copy(run["locale"]),
            )
        resume_after_review(db, run, updated, pending, cmd.decisions)
