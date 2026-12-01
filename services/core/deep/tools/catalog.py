from dataclasses import dataclass, field

from langchain_core.tools import BaseTool

from .bind import bind
from .presentation.action import present_interrupt
from .evidence import verify_evidence


@dataclass(frozen=True)
class ToolCatalog:
    tools: list[BaseTool]
    interrupt_on: dict
    evidence_tools: frozenset[str]
    run_id: str
    specs: dict = field(default_factory=dict)

    @classmethod
    async def discover(cls, gateway, token, run_id, before_call=None):
        specs = await gateway.list_tools(token)
        reviews = {}
        sources = set()
        for spec in specs:
            policy = spec.get("_meta") or {}
            for flag in ("dangerous", "evidence"):
                if flag in policy and type(policy[flag]) is not bool:
                    raise ValueError("Invalid bookstore tool metadata.")
            if policy.get("dangerous"):
                reviews[spec["name"]] = {"allowed_decisions": ["approve", "edit", "reject"]}
            if policy.get("evidence"):
                sources.add(spec["name"])
        tools = [bind(spec, gateway, token, run_id, before_call) for spec in specs]
        return cls(tools, reviews, frozenset(sources), run_id, {spec["name"]: spec for spec in specs})

    def verify(self, answer, messages):
        return verify_evidence(answer, messages, self.evidence_tools, self.run_id)

    def present(self, pending, interrupt_id):
        return present_interrupt(pending, interrupt_id, self.specs)
