"""Resolve explicit references first, then referential follow-ups from delivered user turns."""

import re


def previous_prompts(db, run):
    rows = db.execute(
        """SELECT m.run_id, m.content,
        COALESCE(
            json_extract(r.state, '$.reference.book_id'),
            json_extract(r.state, '$.interrupt.action_requests[0].args.book_id')
        ) AS book_id,
        COALESCE(
            json_extract(r.state, '$.reference.branch_id'),
            json_extract(r.state, '$.interrupt.action_requests[0].args.branch_id')
        ) AS branch_id FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=? AND m.role='user'
        ORDER BY m.rowid DESC LIMIT 17""",
        (run["owner"], run["thread_id"]),
    ).fetchall()
    return [
        (
            row["run_id"],
            f"{row['book_id']} {row['branch_id']}"
            if row["run_id"] != run["id"] and row["book_id"]
            else row["content"],
        )
        for row in rows[1:]
    ]


def referenced_book(books, prompt, prior):
    def find(text):
        matches = named_books(books, text)
        return matches[0] if len(matches) == 1 else None

    match = find(prompt)
    if match:
        return match
    referential = (
        r"\b(it|instead|branch|there|copies|reserve|reservation|hold|that book|"
        r"how many (?:are |were )?(?:left|available|remaining))\b"
        r"|בסניף|הזמן|שמור|להזמין|כמה (?:עותקים|נשארו|נותרו|זמינים)"
    )
    if re.search(referential, prompt, re.IGNORECASE):
        return next((b for _, text in prior if (b := find(text))), None)
    return None


def named_books(books, text):
    normalized = text.casefold()
    return [
        book
        for book in books
        if book["title"].casefold() in normalized
        or book["id"].casefold() in normalized
        or (book["id"] == "piranesi" and "פירנזי" in normalized)
    ]


def named_branches(text):
    return [
        branch
        for branch, label in (("north", "צפון"), ("west", "מערב"), ("central", "מרכז"))
        if re.search(rf"\b{branch}\b|{label}", text, re.IGNORECASE)
    ]


def branch_for(prompt, prior):
    for sentence in [prompt, *(p for _, p in prior)]:
        branches = named_branches(sentence)
        if len(branches) == 1:
            return branches[0]
    return "central"
