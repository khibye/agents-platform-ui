"""Expose MCP schemas to the model and keep bookstore idempotency keys server-owned."""

import hashlib
import json

from langchain_core.tools import StructuredTool
from services.core.store.editing.safety import dangerous_call


class ReplaySafeTool(StructuredTool):
    operation_scope: str

    async def ainvoke(self, input, config=None, **kwargs):
        if not isinstance(input, dict) or input.get("type") != "tool_call" or not input.get("id"):
            raise ValueError("This write requires a checkpointed tool call.")
        identity = json.dumps([self.operation_scope, self.name, input["id"]]).encode()
        args = {**input["args"], "request_id": hashlib.sha256(identity).hexdigest()}
        return await super().ainvoke({**input, "args": args}, config, **kwargs)


def bind(spec, gateway, token, run_id, before_call):
    name = spec["name"]
    schema = spec["inputSchema"]
    policy = spec.get("_meta") or {}
    write_key = policy.get("dangerous") is True and "request_id" in schema.get("properties", {})

    async def execute(**args):
        if before_call is not None:
            await before_call(name)
        if policy.get("dangerous") is True:
            value = await dangerous_call(name, gateway, args, token)
        else:
            value = await gateway.call(name, args, token)
        artifact = {"run": run_id, "source": value} if policy.get("evidence") is True else None
        return json.dumps(value, ensure_ascii=False), artifact

    options = {
        "name": name,
        "description": spec.get("description") or name,
        "args_schema": schema,
        "response_format": "content_and_artifact",
        "coroutine": execute,
    }
    if not write_key:
        return StructuredTool(**options)
    public_schema = {
        **schema,
        "properties": {k: v for k, v in schema["properties"].items() if k != "request_id"},
        "required": [k for k in schema.get("required", []) if k != "request_id"],
    }
    return ReplaySafeTool(**{**options, "args_schema": public_schema}, operation_scope=run_id)
