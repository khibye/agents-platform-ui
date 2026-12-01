"""Keep edited tool arguments visible for explicit approval before graph resume."""

from fastapi import HTTPException


def _choice(action, decision, allowed):
    if decision.type not in allowed:
        raise HTTPException(422, "This decision is unavailable for the proposed action")
    if decision.type == "edit" and action["name"] != decision.edited_action.name:
        raise HTTPException(422, "An edit must address the proposed tool")
    return decision.model_dump(exclude_none=True)


def apply_review(state, decisions):
    pending = state["interrupt"]
    actions = pending["action_requests"]
    if len(decisions) != len(actions):
        raise HTTPException(422, "Review every proposed action")
    allowed = {item["action_name"]: item["allowed_decisions"] for item in pending["review_configs"]}
    choices = [_choice(a, d, allowed.get(a["name"], [])) for a, d in zip(actions, decisions)]
    original = state.get("original_actions", actions)
    if any(choice["type"] == "edit" for choice in choices):
        revised = [
            {**a, "args": c["edited_action"]["args"]} if c["type"] == "edit" else a
            for a, c in zip(actions, choices)
        ]
        review = {**pending, "action_requests": revised, "revision": pending["revision"] + 1}
        return {**state, "original_actions": original, "interrupt": review, "stage": "review"}

    resume = [
        {"type": "edit", "edited_action": {"name": a["name"], "args": a["args"]}}
        if c["type"] == "approve" and a["args"] != before["args"]
        else c
        for c, a, before in zip(choices, actions, original)
    ]
    approved = any(c["type"] == "approve" for c in choices)
    updated = {
        **state,
        "stage": "approved" if approved else "rejected",
        "resume": {pending["id"]: {"decisions": resume}},
    }
    if all(c["type"] == choices[0]["type"] for c in choices):
        return {**updated, "decision": "approved" if approved else "rejected"}
    return updated
