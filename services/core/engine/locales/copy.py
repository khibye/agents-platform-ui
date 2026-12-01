"""Localized agent output; human-authored prompts and source record titles remain untouched."""

import json
from pathlib import Path
from types import MappingProxyType

from services.core.api.contracts import Locale


def _load(locale):
    path = Path(__file__).parent / f"{locale}.json"
    return MappingProxyType(json.loads(path.read_text(encoding="utf-8")))


_CATALOGS = {locale: _load(locale) for locale in ("en", "he")}


class Copy:
    def __init__(self, locale: Locale):
        self._messages = _CATALOGS[locale]

    def __call__(self, key: str, **fields) -> str:
        template = self._messages[key]
        if isinstance(template, dict):
            category = {0: "zero", 1: "one"}.get(fields["quantity"], "other")
            template = template.get(category, template["other"])
        return template.format_map(fields)
