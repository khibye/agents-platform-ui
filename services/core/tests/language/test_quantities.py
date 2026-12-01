import pytest

from services.core.engine.locales.copy import Copy


@pytest.mark.parametrize(("locale", "count", "words"), [
    ("en", 0, "0 copies"), ("en", 1, "1 copy"), ("en", 2, "2 copies"),
    ("he", 0, "אין עותקים"), ("he", 1, "עותק אחד"), ("he", 2, "2 עותקים"),
])
def test_stock_sentence_agrees_with_count(locale, count, words):
    text = Copy(locale)("stock", quantity=count, title="Piranesi", branch="Central")
    assert words in text
    assert "Piranesi" in text and "Central" in text


def test_hebrew_singular_reservation_receipt():
    receipt = Copy("he")("reserved", quantity=1, title="Piranesi", branch="Central")
    assert "הוזמן עותק אחד" in receipt
