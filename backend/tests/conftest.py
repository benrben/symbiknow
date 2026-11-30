import pytest


@pytest.fixture(autouse=True)
def _default_environment(monkeypatch):
    # Senses load real models (seconds each); tests opt in with monkeypatch.setenv("SYMBIKNOW_SENSES", "1").
    monkeypatch.setenv("SYMBIKNOW_SENSES", "0")
    monkeypatch.delenv("SYMBIKNOW_SENSES_OFF", raising=False)
    monkeypatch.delenv("SYMBIKNOW_POINTER_CAP", raising=False)
    monkeypatch.delenv("SYMBIKNOW_POINTER_PER_FILE", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_DTYPE", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_RESIDENT", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    monkeypatch.delenv("SYMBIKNOW_POINTER_WINDOW_WORDS", raising=False)
    monkeypatch.delenv("SYMBIKNOW_ANSWER_LOGIT", raising=False)
    monkeypatch.delenv("SYMBIKNOW_POINTER_LINES", raising=False)


def fake_pointer_scores(query, passages):
    """Weight-free stand-in for the Pointer model: +3 when a passage holds every long query word, -3 when none."""
    words = {word for word in query.lower().replace("?", " ").split() if len(word) > 3}
    scores = []
    for _, text in passages:
        found = {word for word in words if word in text.lower()}
        scores.append(6.0 * len(found) / max(1, len(words)) - 3.0)
    return scores


@pytest.fixture
def local_pointer(monkeypatch):
    """Turn the Pointer sense on with fake_pointer_scores (no model weights are loaded)."""
    from symbiknow import senses

    monkeypatch.setattr(senses, "available", lambda name: True)
    monkeypatch.setattr(senses, "pointer_scores", fake_pointer_scores)


@pytest.fixture
def small_pages(monkeypatch):
    """The old 32 KiB compact page, so paging and continuation code (now only a safety net) stays tested."""
    from symbiknow.search import projection

    monkeypatch.setattr(projection, "COMPACT_BYTES", 32 * 1024)
