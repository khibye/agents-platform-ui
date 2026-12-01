"""Format a completed prose reply without dispatching further bookstore tools."""

import json

from langchain.agents.middleware import AgentMiddleware, AgentState
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from pydantic import ValidationError

from services.core.api.contracts import Answer
from services.core.deep.model.output import InvalidAnswer, verified_result


class FinalState(AgentState):
    final_json_attempted: bool


class StructuredFinal(AgentMiddleware):
    state_schema = FinalState


async def final_result(graph, model, catalog, state, config):
    values = state.values
    if values.get("structured_response") is not None:
        return verified_result(catalog, values)
    if values.get("final_json_attempted"):
        raise InvalidAnswer("The model did not return a structured final answer.")

    schema = json.dumps(Answer.model_json_schema(), ensure_ascii=False)
    instruction = SystemMessage(content="Convert the completed answer into JSON matching this schema. "
                                "Keep the answer's language and facts. Use only evidence tool results "
                                "already present. Do not perform actions. Schema: " + schema)
    request = HumanMessage(content="Format the preceding completed answer as the JSON object now.")
    messages = [message for message in values["messages"] if not (
        isinstance(message, AIMessage) and not message.text and not message.tool_calls
    )]
    formatter = model.bind(response_format={"type": "json_object"})
    reply = await formatter.ainvoke([instruction, *messages, request])
    await graph.aupdate_state(config, {"final_json_attempted": True})
    try:
        answer = Answer.model_validate_json(reply.text)
        result = verified_result(catalog, {**values, "structured_response": answer.model_dump(mode="json")})
    except (ValidationError, ValueError) as exc:
        raise InvalidAnswer("The model did not return a verified structured final answer.") from exc
    await graph.aupdate_state(config, {"structured_response": result["result"]})
    return result
