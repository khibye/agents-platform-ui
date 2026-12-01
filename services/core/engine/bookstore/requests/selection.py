"""A single approved write has one title, one branch and one quantity."""

import re
from dataclasses import dataclass

from ..context import branch_for, named_books, named_branches, referenced_book
from .write import asks_for_write, cancels_write, same_title_lookup, unresolved_target


@dataclass(frozen=True)
class Request:
    text: str
    book: dict | None
    branch: str
    reserve: bool


def select_request(books, clauses, prior):
    writes = [text for text in clauses if asks_for_write(text)]
    if len(writes) > 1 or (writes and any(cancels_write(text) for text in clauses)):
        return None
    if not writes:
        read_clauses = [text for text in clauses if not cancels_write(text)]
        text = " ".join(read_clauses or clauses)
        return Request(text, referenced_book(books, text, prior), branch_for(text, prior), False)

    text = writes[0]
    explicit_books = named_books(books, text)
    if (
        unresolved_target(text, explicit_books)
        or len(explicit_books) > 1
        or len(named_branches(text)) > 1
    ):
        return None
    if re.search(r"\b(if|unless|either|or)\b|(?:^|\s)(?:אם|או)(?:\s|$)", text, re.IGNORECASE):
        return None

    return resolve_write(books, clauses, text, prior)


def resolve_write(books, clauses, text, prior):
    reads = [clause for clause in clauses if clause != text]
    earlier = " ".join(clauses[:clauses.index(text)])
    relative_book = re.search(r"\b(it|that book|this book)\b|אותו", text, re.IGNORECASE)
    relative_branch = re.search(r"\bthere\b|\bשם\b", text, re.IGNORECASE)
    antecedents = named_books(books, earlier) if relative_book else []
    if len(antecedents) > 1:
        return None
    book = antecedents[0] if antecedents else referenced_book(books, text, prior)
    if reads and (not book or not all(same_title_lookup(read, books, book) for read in reads)):
        return None
    branch = branch_for(text, prior)
    if earlier and not named_branches(text) and (relative_book or relative_branch):
        referenced = named_branches(earlier)
        if len(referenced) > 1 or (relative_branch and not referenced):
            return None
        if referenced:
            branch = referenced[0]
    return Request(text, book, branch, True)
