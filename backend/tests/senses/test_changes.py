import pytest

from symbiknow import senses
from symbiknow.senses import changes, runtime

V1 = """# Setup
The backend listens on port 9000.
Install the packages with uv sync.
The old cache folder is removed on start.
Tests run on every push."""
V2 = """# Setup
The backend listens on port 8765.
Install all the packages with uv sync first.
Tests run on every push.
The frontend dev server uses port 5173."""


def test_lines_skip_short_and_repeated_lines():
    assert changes.lines_of(["# Setup\nA b c\nok", "# Setup\nA b c\nd e f"]) == ["A b c", "d e f"]


def test_edits_pair_lines_and_list_added_and_removed():
    found = changes.edits(changes.lines_of([V1]), changes.lines_of([V2]))
    assert ("The backend listens on port 9000.", "The backend listens on port 8765.") in found
    assert ("Install the packages with uv sync.", "Install all the packages with uv sync first.") in found
    assert ("The old cache folder is removed on start.", None) in found
    assert (None, "The frontend dev server uses port 5173.") in found
    assert all("Tests run on every push." not in pair for pair in found)


def _fake_judge(pairs, filename=None):
    return [3.0 if "port" in old else -2.0 for old, new in pairs]


@pytest.fixture
def judge_on(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setattr(senses, "available", lambda name: True)
    monkeypatch.setattr(senses, "change_scores", _fake_judge)


def test_record_version_lists_changed_facts(tmp_path, judge_on):
    meta = {"document_id": "doc", "filename": "setup.md"}
    assert changes.record_version(tmp_path, {**meta, "version": "v1"}, [V1]) is None
    out = changes.record_version(tmp_path, {**meta, "version": "v2"}, [V2])
    assert out["previous"] == "v1"
    assert out["counts"] == {"changed": 1, "same_fact": 1, "added": 1, "removed": 1, "unjudged": 0}
    changed = [i for i in out["items"] if i["kind"] == "changed"]
    assert changed == [{"kind": "changed", "old": "The backend listens on port 9000.",
                        "new": "The backend listens on port 8765.", "score": 3.0}]
    assert changes.changes(tmp_path, "doc") == out
    assert changes.changes(tmp_path, "doc", "v1") is None
    assert changes.summary(tmp_path, "doc") == {"v2": out["counts"]}


def test_off_writes_nothing(tmp_path):
    assert runtime.enabled("change") is False  # tests default to senses off
    changes.record_version(tmp_path, {"document_id": "d", "version": "v1"}, [V1])
    assert not (tmp_path / "senses").exists()


def test_judge_failure_never_raises(tmp_path, monkeypatch, judge_on):
    meta = {"document_id": "doc", "filename": "setup.md"}
    changes.record_version(tmp_path, {**meta, "version": "v1"}, [V1])
    monkeypatch.setattr(senses, "change_scores", lambda *a, **k: (_ for _ in ()).throw(RuntimeError("boom")))
    assert changes.record_version(tmp_path, {**meta, "version": "v2"}, [V2]) is None


def _shipped():
    runtime._check.cache_clear()
    return runtime._check(str(runtime.root()), "change") is None


@pytest.mark.skipif(not _shipped(), reason="shipped change weights not present (git lfs pull)")
def test_real_change_list(tmp_path, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    meta = {"document_id": "doc", "filename": "setup.md"}
    changes.record_version(tmp_path, {**meta, "version": "v1"}, [V1])
    out = changes.record_version(tmp_path, {**meta, "version": "v2"}, [V2])
    kinds = {i.get("old"): i["kind"] for i in out["items"]}
    assert kinds["The backend listens on port 9000."] == "changed"


def test_unrelated_bullets_of_a_notes_file_are_not_paired_as_an_edit():
    # Two different bullets an agent rewrote in one save (difflib ratio 0.40): a removed line and an added one.
    old = ["- 2026-11-29: re-narrating one scene: rerunning make_narration.py shifts other lines by a few hundredths"]
    new = ["- 2026-12: make_narration.py read the wrong table column (window as text); fixed to read the VO column"]
    assert changes.edits(old, new) == [(old[0], None), (None, new[0])]
    # The exact lines of a real correction on Factory Anything's Brain (2026-11-30), difflib ratio 0.59.
    kept = ["- 2026-12: hook change: regenerating all lines with make_narration.py is fine; unchanged lines come out the "
            "same. Compare with work/narration-prev.wav if needed."]
    fixed = ["- 2026-12: hook change: regenerating all lines with make_narration.py is fine. (2026-11-30 correction: "
             "Piper is NOT deterministic - unchanged lines vary ~10% per run, so re-measure every rebuild; the fitter "
             "adapts.)"]
    assert changes.edits(kept, fixed) == [(kept[0], fixed[0])]  # a real correction stays one edited line
