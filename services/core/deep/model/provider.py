from langchain_openai import ChatOpenAI

from ..settings import ModelSettings


class ZaiChat(ChatOpenAI):
    def bind_tools(self, tools, *, tool_choice=None, **kwargs):
        # ToolStrategy requests "any"; Z.ai's chat API accepts only "auto".
        return super().bind_tools(tools, tool_choice="auto", **kwargs)


def zai_model():
    settings = ModelSettings.load()
    return ZaiChat(
        model=settings.model,
        api_key=settings.api_key,
        base_url=settings.base_url,
        use_responses_api=False,
        extra_body={} if settings.model.startswith("glm-5.") else {"thinking": {"type": "disabled"}},
    )
