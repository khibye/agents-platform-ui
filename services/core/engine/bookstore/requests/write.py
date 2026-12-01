"""Conservative recognition of the demo's supported reservation instruction."""

import re

from ..context import named_branches

_WRITE = re.compile(r"\b(reserve|hold)\b|להזמין|הזמן|שמור", re.IGNORECASE)
_NEGATIVE = re.compile(
    r"\b(?:not|don't|don’t|never|cancel|without|no reservation)\b|אל תזמין|אל תשמור|לא להזמין",
    re.IGNORECASE,
)
_REFERENCE = re.compile(
    r"\b(?:it|that book|this book|copies|one copy)\b|אותו|עותקים", re.IGNORECASE
)


def asks_for_write(text):
    return bool(_WRITE.search(text) and not _NEGATIVE.search(text))


def cancels_write(text):
    return bool(_NEGATIVE.search(text) and (_WRITE.search(text) or "תזמין" in text))


def unresolved_target(text, explicit_book):
    if not named_branches(text) and re.search(r"\bat\s+(?!the time\b)|בסניף", text, re.IGNORECASE):
        return True
    if explicit_book:
        return False
    if re.search(r"\bof\s+(?!it\b|(?:this|that) book\b)\w+", text, re.IGNORECASE):
        return True
    return not _REFERENCE.search(text)


def same_title_lookup(text, books, selected):
    from ..context import named_books

    titles = named_books(books, text)
    if titles:
        return all(title["id"] == selected["id"] for title in titles)
    # A relative lookup can name a branch or ask about availability. An unknown
    # title or a whole-catalog request must not disappear behind a reservation.
    vocabulary = r"check|look|up|show|compare|count|stock|availability|inventory|copies|it|its|the|other|at|in|of|for|branch(?:es)?|there|north|west|central|\d+|בדוק|זמינות|מלאי|בסניף|מרכז|צפון|מערב"
    return all(re.fullmatch(vocabulary, word, re.IGNORECASE) for word in re.findall(r"\w+", text))
