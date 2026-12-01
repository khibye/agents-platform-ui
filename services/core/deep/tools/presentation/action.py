"""Attach presentation metadata without altering the pending tool call."""

from .fields import label, schema_field


def present_action(action, spec):
    schema = spec.get("inputSchema", {})
    props = schema.get("properties", {})
    fields = [
        schema_field(key, props.get(key, {}), schema.get("required", []))
        for key in action["args"]
    ]
    description = spec.get("description", "")
    return {
        **action,
        "description": description,
        "display": {"title": spec.get("title") or label(action["name"]),
                    "description": description, "fields": [field for field in fields if field]},
    }


def present_interrupt(pending, interrupt_id, specs):
    return {
        **pending,
        "id": interrupt_id,
        "action_requests": [present_action(action, specs.get(action["name"], {}))
                            for action in pending["action_requests"]],
    }
