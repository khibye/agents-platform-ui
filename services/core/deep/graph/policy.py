from pathlib import Path

from langchain.agents.middleware import AgentMiddleware
from langchain_core.messages import SystemMessage, ToolMessage

from services.core.engine.locales.copy import Copy

PROMPT = Path(__file__).with_name("prompt.txt").read_text(encoding="utf-8").strip()


class BookstoreOnly(AgentMiddleware):
    def __init__(self, tools, locale, progress):
        self.names = frozenset(tool.name for tool in tools)
        language = "Hebrew" if locale == "he" else "English"
        self.system = SystemMessage(content=f"{PROMPT}\nAnswer in {language}.")
        self.copy = Copy(locale)
        self.progress = progress

    async def awrap_model_call(self, request, handler):
        await self.progress(self.copy("agent_thinking"))
        tools = [tool for tool in request.tools if getattr(tool, "name", None) in self.names]
        return await handler(request.override(tools=tools, system_message=self.system))

    async def awrap_tool_call(self, request, handler):
        call = request.tool_call
        if call["name"] not in self.names:
            return ToolMessage(
                content="Use a bookstore tool.", tool_call_id=call["id"], status="error"
            )
        return await handler(request)
