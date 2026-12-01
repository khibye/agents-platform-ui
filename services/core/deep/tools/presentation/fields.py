"""Read ordinary primitive input fields from a discovered MCP JSON Schema."""

import re


def label(key, title=None):
    text = title or re.sub(r"[_-]+", " ", key)
    text = re.sub(r"\s+id$", "", text, flags=re.IGNORECASE)
    return text[:1].upper() + text[1:]


def schema_field(key, schema, required):
    kind = "enum" if schema.get("enum") else schema.get("type")
    if kind not in ("string", "integer", "number", "boolean", "enum"):
        return None
    value = {"key": key, "kind": kind, "label": label(key, schema.get("title")),
             "required": key in required}
    if kind in ("integer", "number"):
        value = {**value, **{name: schema[source] for name, source in
                            (("min", "minimum"), ("max", "maximum")) if source in schema}}
    if kind == "enum":
        value = {**value, "options": schema["enum"]}
    return value
