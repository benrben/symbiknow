import os

import pytest

from symbiknow.search import pointer


def _matches():
    return [
        {"document_id": "a", "filename": "a.md", "retrieval": {"score": 0.9},
         "evidence": [{"evidence_id": "a1", "text": "intro"}, {"evidence_id": "a2", "text": "port 9000"}]},
        {"document_id": "b", "filename": "b.md", "retrieval": {"score": 0.8},
         "evidence": [{"evidence_id": "b1", "text": "the backend listens on port 8765"}]},
    ]


def _fake(query, passages):
    return [10.0 if "backend" in text else 5.0 if "port" in text else 0.0 for _, text in passages]


def test_off_by_default_returns_same_object():
    matches = _matches()
    assert pointer.resort("which port does the backend use?", matches) is matches


def test_resort_orders_documents_and_passages(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_POINTER_MODEL", "/fake")
    monkeypatch.setattr(pointer, "scores", _fake)
    out = pointer.resort("which port does the backend use?", _matches())
    assert [m["document_id"] for m in out] == ["b", "a"]
    assert [e["evidence_id"] for e in out[1]["evidence"]] == ["a2", "a1"]
    assert out[0]["retrieval"] == {"score": 0.8, "pointer_score": 10.0}
    # never adds or drops anything
    assert sorted(e["evidence_id"] for m in out for e in m["evidence"]) == ["a1", "a2", "b1"]


def test_cap_keeps_unscored_passages_last_in_retrieval_order(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_POINTER_MODEL", "/fake")
    monkeypatch.setenv("SYMBIKNOW_POINTER_CAP", "1")
    seen = []
    monkeypatch.setattr(pointer, "scores", lambda q, p: seen.extend(p) or [1.0] * len(p))
    out = pointer.resort("q", _matches())
    assert len(seen) == 1
    assert [m["document_id"] for m in out] == ["a", "b"]
    assert out[1]["retrieval"]["pointer_score"] is None


def test_bad_cap_is_loud(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_POINTER_MODEL", "/fake")
    monkeypatch.setenv("SYMBIKNOW_POINTER_CAP", "lots")
    with pytest.raises(ValueError, match="SYMBIKNOW_POINTER_CAP"):
        pointer.resort("q", _matches())


REAL = "/Users/benreich/Projects/crazyidea/tinyjev/work/pointer/R2/model"


@pytest.mark.skipif(not os.path.isdir(REAL), reason="trained Pointer model not on this machine")
def test_real_pointer_prefers_the_answering_passage(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_POINTER_MODEL", REAL)
    monkeypatch.setenv("SYMBIKNOW_POINTER_DEVICE", "cpu")
    out = pointer.resort("Which port does the backend listen on?", _matches())
    assert out[0]["document_id"] == "b"
