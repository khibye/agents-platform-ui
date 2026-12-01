"""Recognize small demo quantities; ambiguous requests need clarification."""
import re

LIMIT = 20
_ENGLISH = dict(zip(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
    "fifteen sixteen seventeen eighteen nineteen twenty".split(),
    range(LIMIT + 1),
))
_WORDS = _ENGLISH | {
    "אפס": 0, "אחד": 1, "שני": 2, "שניים": 2, "שלושה": 3,
    "ארבעה": 4, "חמישה": 5, "שישה": 6, "שבעה": 7, "שמונה": 8,
    "תשעה": 9, "עשרה": 10,
}
_AMOUNT = re.compile(r"(?<!\w)[+−-]?\d+(?:[.,]\d+)*|\b(?:" + "|".join(_WORDS) + r")\b")


def requested_amount(prompt: str) -> int | None:
    text = prompt.casefold()
    candidates = _AMOUNT.findall(text)
    if not candidates:
        return None if re.search(r"\b(copies|עותקים|dozen|hundred|thousand)\b", text) else 1
    if len(candidates) != 1 or re.search(r"\b(hundred|thousand|dozen)\b", text):
        return None
    token = candidates[0]
    value = _WORDS.get(token)
    if value is None and token.isdecimal() and len(token) <= 2:
        value = int(token)
    return value if value is not None and 1 <= value <= LIMIT else None
