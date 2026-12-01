from langchain_core.messages import ToolMessage
from pydantic import HttpUrl, ValidationError


def source_record(message, tools, run_id):
    if not isinstance(message, ToolMessage) or message.name not in tools or message.status != "success":
        return None
    artifact = message.artifact
    if not isinstance(artifact, dict) or artifact.get("run") != run_id:
        return None
    source = artifact.get("source")
    if not isinstance(source, dict) or not isinstance(source.get("title"), str):
        return None
    try:
        return source["title"], str(HttpUrl(source.get("link")))
    except (TypeError, ValidationError):
        return None


def verify_evidence(answer, messages, tools, run_id):
    returned = {source_record(message, tools, run_id) for message in messages}
    for section in answer.sections:
        for citation in section.evidences:
            if (citation.title, str(citation.link)) not in returned:
                raise ValueError("A citation did not come from a bookstore evidence tool.")
    return answer
