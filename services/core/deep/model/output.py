from pydantic import ValidationError

from services.core.api.contracts import Answer


class InvalidAnswer(ValueError):
    """The graph finished but did not supply a usable, source-verified answer."""


def verified_result(catalog, state):
    try:
        answer = Answer.model_validate(state.get("structured_response"))
        catalog.verify(answer, state["messages"])
    except (ValidationError, ValueError) as exc:
        raise InvalidAnswer("The final bookstore answer could not be verified.") from exc
    return {"result": answer.model_dump(mode="json")}
