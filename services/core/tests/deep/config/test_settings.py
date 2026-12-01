import pytest
from services.core.deep.settings import MissingModelKey, ModelSettings


def test_key_file_is_reread_without_exposing_its_value(tmp_path, monkeypatch):
    monkeypatch.delenv("ZAI_API_KEY", raising=False)
    path = tmp_path / ".env"
    with pytest.raises(MissingModelKey, match=r"services/core/\.env"):
        ModelSettings.load(path)
    path.write_text("ZAI_API_KEY=file-test-value\n")
    assert ModelSettings.load(path).api_key.get_secret_value() == "file-test-value"
    monkeypatch.setenv("ZAI_API_KEY", "env-test-value")
    settings = ModelSettings.load(path)
    assert settings.api_key.get_secret_value() == "env-test-value"
    assert "env-test-value" not in repr(settings)


def test_plain_http_requires_loopback(tmp_path, monkeypatch):
    monkeypatch.setenv("ZAI_API_KEY", "fake")
    monkeypatch.setenv("ZAI_BASE_URL", "http://example.com/v4")
    with pytest.raises(ValueError, match="HTTPS"):
        ModelSettings.load(tmp_path / ".env")
