from services.core.store.database import new_id

from .amount import LIMIT


def display(args, maximum, title, branch, copy):
    qty = args["quantity"]
    return {
        "book_title": title,
        "branch_name": branch,
        "title": copy("reserve", quantity=qty, title=title),
        "subtitle": copy("branch", branch=branch),
        "fields": [
            {
                "key": "quantity",
                "kind": "integer",
                "min": 1,
                "max": maximum,
                "label": copy("quantity"),
            }
        ],
    }


def interrupt(args, maximum, title, branch, copy):
    limit = min(LIMIT, maximum)
    return {
        "id": new_id(),
        "operation_id": new_id(),
        "revision": 1,
        "max_quantity": limit,
        "action_requests": [
            {
                "name": "reserve_book",
                "args": args,
                "description": copy("approval_context", title=title, branch=branch),
                "display": display(args, limit, title, branch, copy),
            }
        ],
        "consequence": copy("consequence"),
        "review_configs": [
            {"action_name": "reserve_book", "allowed_decisions": ["approve", "edit", "reject"]}
        ],
    }
