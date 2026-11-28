import pytest

from symbiknow import senses
from symbiknow.search import pointer
from symbiknow.senses import runtime


def _matches():
    return [
        {"document_id": "a", "filename": "a.md", "retrieval": {"score": 0.9},
         "evidence": [{"evidence_id": "a1", "text": "intro"}, {"evidence_id": "a2", "text": "port 9000"}]},
        {"document_id": "b", "filename": "b.md", "retrieval": {"score": 0.8},
         "evidence": [{"evidence_id": "b1", "text": "the backend listens on port 8765"}]},
    ]


def _fake(query, passages):
    return [10.0 if "backend" in text else 5.0 if "port" in text else 0.0 for _, text in passages]


@pytest.fixture
def fake_pointer(monkeypatch):
    monkeypatch.setattr(senses, "available", lambda name: True)
    monkeypatch.setattr(senses, "pointer_scores", _fake)


def test_off_returns_same_object():
    matches = _matches()
    assert pointer.resort("which port does the backend use?", matches) is matches


def test_resort_orders_documents_and_passages(fake_pointer):
    out = pointer.resort("which port does the backend use?", _matches())
    assert [m["document_id"] for m in out] == ["b", "a"]
    assert [e["evidence_id"] for e in out[1]["evidence"]] == ["a2", "a1"]
    assert out[0]["retrieval"] == {"score": 0.8, "pointer_score": 10.0}
    assert sorted(e["evidence_id"] for m in out for e in m["evidence"]) == ["a1", "a2", "b1"]


def test_cap_keeps_unscored_passages_last_in_retrieval_order(monkeypatch, fake_pointer):
    monkeypatch.setenv("SYMBIKNOW_POINTER_CAP", "1")
    seen = []
    monkeypatch.setattr(senses, "pointer_scores", lambda q, p: seen.extend(p) or [1.0] * len(p))
    out = pointer.resort("q", _matches())
    assert len(seen) == 1
    assert [m["document_id"] for m in out] == ["a", "b"]
    assert out[1]["retrieval"]["pointer_score"] is None


def test_plain_search_reads_only_each_files_first_passages_but_ask_reads_all(monkeypatch, fake_pointer):
    seen = []
    monkeypatch.setattr(senses, "pointer_scores", lambda q, p: seen.extend(t for _, t in p) or [1.0] * len(p))
    matches = _matches()
    matches[0]["evidence"].append({"evidence_id": "a3", "text": "third passage"})
    out = pointer.resort("q", matches)
    assert seen == ["intro", "port 9000", "the backend listens on port 8765"]
    assert [e["evidence_id"] for e in out[0]["evidence"]][-1] == "a3"  # unscored stays, after the scored ones
    seen.clear()
    pointer.score_all("q", matches)
    assert len(seen) == 4
    monkeypatch.setenv("SYMBIKNOW_POINTER_PER_FILE", "0")
    with pytest.raises(ValueError, match="SYMBIKNOW_POINTER_PER_FILE"):
        pointer.resort("q", _matches())


def test_half_precision_on_gpu_full_on_cpu(monkeypatch):
    assert runtime._dtype("cpu") == "float32" and runtime._dtype("mps") == "float16"
    monkeypatch.setenv("SYMBIKNOW_SENSES_DTYPE", "float32")
    assert runtime._dtype("mps") == "float32"
    monkeypatch.setenv("SYMBIKNOW_SENSES_DTYPE", "bfloat8")
    with pytest.raises(ValueError, match="SYMBIKNOW_SENSES_DTYPE"):
        runtime._dtype("mps")


def test_pointer_reads_the_stretch_that_matches_the_question(monkeypatch):
    seen = []
    monkeypatch.setattr(runtime, "_cross", lambda name, pairs: seen.extend(p for _, p in pairs) or [0.0] * len(pairs))
    text = " ".join(f"w{i}" for i in range(300)) + " the backend listens on port 8765 " + " ".join(
        f"x{i}" for i in range(300))
    monkeypatch.setattr(runtime, "_device", lambda: "cpu")
    runtime.pointer_scores("Which port does the backend listen on?", [("a.md", text)])
    assert "port 8765" in seen[0] and len(seen[0].split("| text: ")[1].split()) == runtime.WINDOW_WORDS
    seen.clear()
    monkeypatch.setattr(runtime, "_device", lambda: "mps")  # the GPU reads the same stretch
    runtime.pointer_scores("Which port does the backend listen on?", [("a.md", text)])
    assert "port 8765" in seen[0] and len(seen[0].split("| text: ")[1].split()) == runtime.WINDOW_WORDS
    monkeypatch.setenv("SYMBIKNOW_POINTER_WINDOW_WORDS", "0")
    monkeypatch.setattr(runtime, "_device", lambda: "cpu")
    seen.clear()
    runtime.pointer_scores("Which port?", [("a.md", text)])
    assert seen[0].endswith(text)
    monkeypatch.setenv("SYMBIKNOW_POINTER_WINDOW_WORDS", "-1")
    with pytest.raises(ValueError, match="SYMBIKNOW_POINTER_WINDOW_WORDS"):
        runtime.pointer_scores("q", [("a.md", text)])


def test_bad_cap_is_loud(monkeypatch, fake_pointer):
    monkeypatch.setenv("SYMBIKNOW_POINTER_CAP", "lots")
    with pytest.raises(ValueError, match="SYMBIKNOW_POINTER_CAP"):
        pointer.resort("q", _matches())


def test_settings_turn_senses_off(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_OFF", "pointer, change")
    assert not runtime.enabled("pointer") and not runtime.enabled("change") and runtime.enabled("eyes")
    monkeypatch.setenv("SYMBIKNOW_SENSES", "0")
    assert runtime.unavailable_reason("eyes") == "turned off by settings"


def test_manifest_rejects_changed_and_lfs_pointer_files(tmp_path, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    (tmp_path / "change").mkdir()
    weights = tmp_path / "change" / "model.safetensors"
    weights.write_bytes(b"real bytes")
    import hashlib
    import json
    (tmp_path / "manifest.json").write_text(json.dumps(
        {"change": {"model.safetensors": hashlib.sha256(b"real bytes").hexdigest()}}))
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))
    runtime._check.cache_clear()
    assert runtime.available("change")
    assert "no manifest entry" in runtime.unavailable_reason("eyes")
    weights.write_bytes(b"version https://git-lfs.github.com/spec/v1\noid sha256:abc\n")
    runtime._check.cache_clear()
    assert "git lfs pull" in runtime.unavailable_reason("change")
    weights.write_bytes(b"other bytes")
    runtime._check.cache_clear()
    assert "does not match" in runtime.unavailable_reason("change")
    with pytest.raises(RuntimeError, match="unavailable"):
        senses.change_scores([("a", "b")])
    runtime._check.cache_clear()


def _shipped(name):
    runtime._check.cache_clear()
    return runtime._check(str(runtime.root()), name) is None


@pytest.mark.skipif(not _shipped("pointer"), reason="shipped Pointer weights not present (git lfs pull)")
def test_real_pointer_prefers_the_answering_passage(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    out = pointer.resort("Which port does the backend listen on?", _matches())
    assert out[0]["document_id"] == "b"


@pytest.mark.skipif(not _shipped("change"), reason="shipped change weights not present (git lfs pull)")
def test_real_change_judge(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    changed, same = senses.change_scores([
        ("The backend listens on port 9000.", "The backend listens on port 8765."),
        ("The backend listens on port 9000.", "The backend listens on port 9000, so open that port."),
    ])
    assert changed > 0 > same


@pytest.mark.skipif(not _shipped("eyes"), reason="shipped Eyes weights not present (git lfs pull)")
def test_real_eyes(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    q = senses.embed_query("Which port does the backend listen on?")
    a, b = senses.embed_passages([("setup.md", "The backend listens on port 9000."),
                                  ("recipes.md", "Bake the bread for forty minutes.")])
    assert float(q @ a) > float(q @ b)


def test_batches_are_sized_by_tokens(monkeypatch):
    short = [("q?", "title: a | text: " + "word " * 12)] * 200
    long = [("q?", "title: a | text: " + "word " * 400)] * 20
    assert [len(g) for g in runtime._token_groups("pointer", short)] == [150, 50]
    assert all(len(g) <= runtime.BATCH for g in runtime._token_groups("pointer", long))
    mixed = runtime._token_groups("pointer", long[:3] + short[:5])
    assert sorted(i for g in mixed for i in g) == list(range(8)) and mixed[0][0] >= 3  # every pair once, short first
