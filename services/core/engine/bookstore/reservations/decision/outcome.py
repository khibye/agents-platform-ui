"""Durable account of the single tool decision, retained if the user changes course."""

from ...lookup.sections import answer, result


def rejection(state, fallback_name, copy):
    pending = state["interrupt"]
    action = pending["action_requests"][0]
    fields = action.get("display", {})
    text = copy(
        "rejected",
        quantity=action["args"]["quantity"],
        title=fields.get("book_title", action["args"]["book_id"]),
        branch=fields.get("branch_name", action["args"]["branch_id"]),
        account=pending.get("requested_by", {}).get("name", fallback_name),
    )
    return {**state, "stage": "reporting", "tool_outcome": answer(text)}


def with_findings(state, findings):
    sections = [*state["tool_outcome"]["sections"], *findings["sections"]]
    return result(
        [{**section, "order": index} for index, section in enumerate(sections, 1)],
        [*findings["unresolved"], *state.get("remaining_requests", [])],
    )
