from deepagents import create_deep_agent
from langchain.agents.structured_output import ToolStrategy
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
from langgraph.types import Command

from services.core.api.contracts import Answer
from services.core.engine.locales.copy import Copy

from ..model.provider import zai_model
from ..tools.catalog import ToolCatalog
from .policy import BookstoreOnly
from .final.format import StructuredFinal, final_result


class BookstoreGraph:
    def __init__(self, gateway, checkpoint_path, model_factory=None):
        self.gateway = gateway
        self.path = str(checkpoint_path)
        self.model_factory = model_factory or zai_model

    async def close(self):
        await self.gateway.close()

    async def run(self, key, messages, resume, token, locale, progress):
        model = self.model_factory()
        copy = Copy(locale)

        async def before_tool(name):
            await progress(copy("agent_tool", tool=name))

        catalog = await ToolCatalog.discover(self.gateway, token, key, before_tool)
        async with AsyncSqliteSaver.from_conn_string(self.path) as saver:
            graph = create_deep_agent(
                model=model,
                tools=catalog.tools,
                middleware=[BookstoreOnly(catalog.tools, locale, progress), StructuredFinal()],
                checkpointer=saver,
                interrupt_on=catalog.interrupt_on,
                response_format=ToolStrategy(Answer.model_json_schema()),
            )
            config = {"configurable": {"thread_id": key}}
            state = await graph.aget_state(config)
            if state.interrupts:
                pending = state.interrupts[0]
                if not resume or pending.id not in resume:
                    return {"interrupt": catalog.present(pending.value, pending.id)}
                payload = Command(resume=resume)
            elif not state.values:
                payload = {"messages": messages}
            elif state.values.get("structured_response") is not None:
                return await final_result(graph, model, catalog, state, config)
            elif state.next:
                payload = None
            else:
                return await final_result(graph, model, catalog, state, config)

            await graph.ainvoke(payload, config, durability="sync")
            state = await graph.aget_state(config)
            if state.interrupts:
                pending = state.interrupts[0]
                return {"interrupt": catalog.present(pending.value, pending.id)}
            return await final_result(graph, model, catalog, state, config)
