import pytest


@pytest.fixture(autouse=True)
def _default_jev_search_mode(monkeypatch):
    # The MCP module loads the developer's .env; tests opt into experiments explicitly.
    monkeypatch.delenv("SYMBIKNOW_JEV_SEARCH_MODE", raising=False)
    # Senses load real models (seconds each); tests opt in with monkeypatch.setenv("SYMBIKNOW_SENSES", "1").
    monkeypatch.setenv("SYMBIKNOW_SENSES", "0")
    monkeypatch.delenv("SYMBIKNOW_SENSES_OFF", raising=False)
    monkeypatch.delenv("SYMBIKNOW_POINTER_CAP", raising=False)
