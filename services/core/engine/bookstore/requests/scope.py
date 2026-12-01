"""Split explicit actions while preserving the user’s wording for unresolved requests."""

import re

from services.core.api.contracts import Unresolved

_EXTERNAL = re.compile(
    r"\b(?:e-?mail|messag(?:e|ing)|schedule|meeting|calendar)\b|מייל|פגישה|הודעה", re.IGNORECASE
)
_EN_ACTION = r"(?:e-?mail|send|message|schedule|check|look|compare|show|reserve|hold|list|find)\b"
_PREFIX = r"(?:(?:please|just|also|then|do not|don't|don’t|never)\s+)*"
_SEPARATORS = re.compile(
    rf"(?:[;\n.!?]|,\s*(?:(?:and|but)\s+)?|\b(?:and|then|but)\s+)\s*(?={_PREFIX}{_EN_ACTION})"
    r"|\s+ו(?=(?:אל\s+)?(?:שלח|בדוק|השווה|הזמן|שמור|תזמין|קבע))",
    re.IGNORECASE,
)


def split_request(prompt, copy):
    local, remaining = [], []
    for clause in _SEPARATORS.split(prompt):
        text = clause.strip()
        if not text:
            continue
        if _EXTERNAL.search(text):
            issue = Unresolved(point=text, why_it_matters=copy("unresolved"))
            remaining.append(issue.model_dump())
        else:
            local.append(text)
    return local, remaining
