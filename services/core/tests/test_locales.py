import json
from pathlib import Path
from string import Formatter

from .conftest import events


def test_catalogs_have_the_same_named_fields():
    directory = Path(__file__).parents[1] / "engine" / "locales"
    catalogs = [json.loads((directory / f"{locale}.json").read_text()) for locale in ("en", "he")]

    def fields(template):
        return {name for _, name, _, _ in Formatter().parse(template) if name}

    def shape(catalog):
        result = {}
        for key, entry in catalog.items():
            if isinstance(entry, str):
                result[key] = fields(entry)
                continue
            base = fields(entry["other"])
            for variant in entry.values():
                assert fields(variant) - {"quantity"} == base - {"quantity"}
            result[key] = base
        return result

    assert shape(catalogs[0]) == shape(catalogs[1])


async def test_hebrew_output_keeps_source_titles(session):
    stream = events(await session.send("בדוק מלאי של פירנזי בסניף המרכזי", locale="he"))
    final = stream[-1]["x_tact"]["payload"]
    assert "זמינים 4 עותקים של Piranesi" in final["sections"][0]["content"]
    assert any(
        "בודק" in item["choices"][0]["delta"].get("reasoning_content", "") for item in stream
    )
