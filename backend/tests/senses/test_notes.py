"""Notes on lines: a changed fact puts notes on other lines that still state the old detail; notes follow edits."""
import re

import pytest

from symbiknow import senses
from symbiknow.library import storage
from symbiknow.senses import changes, notes

README_V1 = "# Run\nThe backend listens on port 8765.\nInstall the packages with uv sync first."
README_V2 = "# Run\nThe backend listens on port 9000.\nInstall the packages with uv sync first."
SETUP_V1 = ("# Setup\nOpen http://127.0.0.1:8765 in your browser to reach the backend.\n"
            "Keep the data folder in backups.")
OTHER = "# Frontend\nThe frontend dev server listens on port 5173 during development."


def _judge(pairs, filename=None):
    """Fake change judge: an edit that changes a number changed a fact."""
    return [4.0 if re.findall(r"\d+", old) != re.findall(r"\d+", new) else -3.0 for old, new in pairs]


@pytest.fixture
def library(tmp_path, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setattr(senses, "available", lambda name: name == "change")  # Eyes off: tokens decide
    monkeypatch.setattr(senses, "change_scores", _judge)
    docs = {}
    for name, text in (("readme.md", README_V1), ("setup.md", SETUP_V1), ("frontend.md", OTHER)):
        meta = storage.save_file(tmp_path, text.encode(), name)
        changes.record_version(tmp_path, meta, [text])
        docs[name] = meta
    return tmp_path, docs


def save(root, meta, text):
    new = storage.save_file(root, text.encode(), meta["filename"], document_id=meta["document_id"],
                            expected_version=meta["version"])
    return new, changes.record_version(root, new, [text])


def test_a_changed_fact_notes_other_lines_that_still_say_it(library):
    root, docs = library
    _, payload = save(root, docs["readme.md"], README_V2)
    assert payload["counts"]["changed"] == 1 and payload["notes_created"] == 1
    [note] = notes.store.notes(root, status="open")
    assert note["document_id"] == docs["setup.md"]["document_id"]
    assert note["line"] == "Open http://127.0.0.1:8765 in your browser to reach the backend."
    assert note["kind"] == "may_be_outdated" and note["author"] == "brain" and note["line_number"] == 1
    assert "port 9000" in note["message"] and note["proof"]["version"] == "v2"
    assert notes.store.notes(root, document_id=docs["frontend.md"]["document_id"]) == []  # 5173 is not 8765


def test_fixing_the_line_applies_the_note_and_deleting_it_orphans_it(library):
    root, docs = library
    save(root, docs["readme.md"], README_V2)
    [note] = notes.store.notes(root, status="open")
    fixed = SETUP_V1.replace("8765", "9000")
    setup_v2, _ = save(root, docs["setup.md"], fixed)
    done = notes.store.note(root, note["id"])
    assert done["status"] == "applied" and done["resolved_by"] == "edit" and done["resolved_version"] == "v2"

    # A second change again notes setup.md; this time the line is deleted.
    save(root, storage.read_metadata(root, docs["readme.md"]["document_id"]), README_V2.replace("9000", "9100"))
    [again] = notes.store.notes(root, status="open")
    save(root, setup_v2, "# Setup\nKeep the data folder in backups.")
    assert notes.store.note(root, again["id"])["status"] == "orphan"


def test_an_open_note_follows_its_line_to_the_next_version(library):
    root, docs = library
    save(root, docs["readme.md"], README_V2)
    [note] = notes.store.notes(root, status="open")
    save(root, docs["setup.md"], "# Setup\nA new first line about the project.\n" + SETUP_V1.split("\n", 1)[1])
    moved = notes.store.note(root, note["id"])
    assert moved["status"] == "open" and moved["version"] == "v2" and moved["line_number"] == 2


def test_nobody_checks_their_own_note_and_checks_need_a_reason(library):
    root, docs = library
    setup = docs["setup.md"]
    note = notes.conclude(root, setup["document_id"], "v1", "Keep the data folder in backups.",
                          "Backups should also include temp/ (README says so).", author="agent-a")
    assert note["kind"] == "agent" and note["status"] == "open"
    with pytest.raises(ValueError, match="own note"):
        notes.check(root, note["id"], "applied", "Looks right", by="agent-a")
    with pytest.raises(ValueError, match="reason"):
        notes.check(root, note["id"], "rejected", " ", by="agent-b")
    checked = notes.check(root, note["id"], "rejected", "temp/ is already covered by 'data folder'.", by="agent-b")
    assert checked["status"] == "rejected" and checked["resolved_by"] == "agent-b"
    with pytest.raises(ValueError, match="already rejected"):
        notes.check(root, note["id"], "applied", "again", by="agent-c")
    with pytest.raises(ValueError, match="exact line"):
        notes.conclude(root, setup["document_id"], "v1", "Not a line", "x", author="agent-a")


def test_imagine_lists_lines_an_edit_would_affect_without_saving_anything(library):
    root, docs = library
    hits = notes.affected_lines(root, "The backend listens on port 8765.", "The backend listens on port 9000.")
    assert {h["document_id"] for h in hits} == {docs["readme.md"]["document_id"], docs["setup.md"]["document_id"]}
    assert notes.store.notes(root) == []
    assert notes.removed_details("Uses port 8765 today.", "Uses port 9000 today.") == ["8765"]
    assert notes.removed_details("The cat sat.", "A cat sat.") == []  # no specific detail, no notes


def test_an_older_change_database_gains_the_notes_table_on_first_read(tmp_path):
    import sqlite3

    path = tmp_path / "senses" / "changes.sqlite3"
    path.parent.mkdir(parents=True)
    with sqlite3.connect(path) as db:  # the schema shipped before notes existed
        db.executescript("CREATE TABLE lines (document_id TEXT NOT NULL, version TEXT NOT NULL, filename TEXT NOT NULL,"
                         " lines TEXT NOT NULL, recorded INTEGER NOT NULL, PRIMARY KEY(document_id, version));")
    assert notes.store.notes(tmp_path) == []
    assert notes.listing(tmp_path) == {"notes": [], "count": 0}


def test_dates_and_bare_small_numbers_are_not_details_but_units_keep_them():
    # Stress test on real edits: dates and "check 11" put notes on unrelated lines; "+12%" and "48 GB" were right.
    assert notes.removed_details("Date: 2026-11-16. Status: built", "Date: 2033-11-16. Status: built") == []
    assert notes.removed_details("latest session Nov. 13 21:00 UTC", "latest session Nov. 20 21:00 UTC") == []
    assert notes.removed_details("QA check 11 was not met", "QA check 18 was not met") == []
    assert notes.removed_details("write +12% at 24k", "write +19% at 24k") == ["12"]
    assert notes.removed_details("on the 48 GB Mac", "on the 55 GB Mac") == ["48"]
    assert notes.removed_details("version v2.1 ships", "version v2.2 ships") == ["v2.1"]


def test_a_small_number_with_a_unit_matches_only_the_same_unit():
    # Stress test: "32 px" put notes on "--agents 32", "dependents.py:32" and "Issue #32".
    details = notes._removed("replies show 32 px of space above", "replies show 39 px of space above")
    states = lambda line: bool(notes._states(line, set(notes._words(line)), details))  # noqa: E731
    assert states("pad 32 px here") and states("leave 32px of padding")
    assert not any(map(states, ["Add --agents 32 --ctx 4096", "stores/dependents.py:32 knows", "Issue #32: README"]))
    gb = notes._removed("on the 48 GB Mac", "on the 55 GB Mac")
    assert notes._states("Apple M5 Pro, 48 GiB RAM", {"48"}, gb) == ["48"]
    assert notes._states("wrote 48 tok/s", {"48"}, gb) == []


def test_plain_words_are_not_details_but_values_and_names_are():
    # Factory Anything's Brain (2026-11-30): "scene", "again", "login", "factory" put notes on unrelated lines.
    assert notes.removed_details("narrating one scene again after login", "the narration is fine") == []
    assert notes.removed_details("Read anything in the Factory", "Read it") == []
    assert notes.removed_details("loudnorm to -16 LUFS for promo.mp4 with FastAPI and python3",
                                 "loudnorm to -14 for the cut") == ["lufs", "promo.mp4", "fastapi", "python3"]


def _old_rule_note(root, docs, line, old, new, nid):
    setup = docs["setup.md"]
    notes.store.save_note(root, {
        "id": nid, "document_id": setup["document_id"], "version": "v1", "line": line, "line_number": 1,
        "kind": "may_be_outdated", "status": "open", "author": "brain", "message": "May be outdated", "details": [],
        "proof": {"document_id": "other", "version": "v2", "previous": "v1", "filename": "notes.md", "old": old,
                  "new": new}})


def test_recheck_closes_only_the_notes_todays_rules_would_not_make(library):
    root, docs = library
    line = "Open http://127.0.0.1:8765 in your browser to reach the backend."
    _old_rule_note(root, docs, line, "- 2026-11-29: re-narrating one scene shifts other lines (backend)",
                   "- 2026-12: make_narration.py read the wrong table column", "unpaired")
    _old_rule_note(root, docs, "Keep the data folder in backups.", "Keep the backups folder safe.",
                   "Keep the archive safe.", "plain-word")
    _old_rule_note(root, docs, line, "The backend listens on port 8765.", "The backend listens on port 9000.", "real")
    agent = notes.conclude(root, docs["setup.md"]["document_id"], "v1", "Keep the data folder in backups.",
                           "Check temp/ too.", author="agent-a")
    assert notes.recheck_open(root) == 2
    assert notes.store.note(root, "unpaired")["status"] == "rejected"
    assert notes.store.note(root, "plain-word")["resolved_by"] == "brain-recheck"
    assert notes.store.note(root, "real")["status"] == "open"
    assert notes.store.note(root, agent["id"])["status"] == "open"
    assert notes.recheck_open(root) == 0  # safe to run at every start
