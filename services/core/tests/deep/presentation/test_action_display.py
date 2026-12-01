from services.core.deep.tools.presentation.action import present_interrupt


def test_native_interrupt_has_readable_schema_fields_without_changing_execution():
    pending = {"action_requests": [{"name": "reserve_book", "args": {"quantity": 2, "book_id": "piranesi"},
                                  "description": "Tool execution requires approval Tool: reserve_book Args: raw"}]}
    specs = {"reserve_book": {"name": "reserve_book", "description": "Reserve copies.",
        "inputSchema": {"type": "object", "required": ["quantity", "book_id"],
            "properties": {"quantity": {"type": "integer", "minimum": 1, "maximum": 100},
                           "book_id": {"type": "string", "title": "Book Id"}}}}}
    value = present_interrupt(pending, "interrupt", specs)
    action = value["action_requests"][0]
    assert action["description"] == "Reserve copies."
    assert action["display"]["title"] == "Reserve book"
    assert action["display"]["fields"][0] == {
        "key": "quantity", "kind": "integer", "label": "Quantity", "required": True,
        "min": 1, "max": 100,
    }
    assert action["display"]["fields"][1]["label"] == "Book"
    assert action["args"] == pending["action_requests"][0]["args"]
    assert "display" not in pending["action_requests"][0]
