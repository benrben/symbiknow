"""The date a document speaks for, and the answer's warning when a newer file also answers."""

from symbiknow.search import pointer
from symbiknow.search.dates import stated_date

STATUS = ("Factory Anything current status on 2026-11-19\nSummary: The Chief was merged.\n"
          "Status: Active Owner: Ben Reich Updated: 2026-11-19 Applies to: main")


def test_the_updated_line_wins_over_title_filename_and_upload():
    head = "Plan from 2026-10-01\nStatus: Active Updated: 2026-11-12 Replaces: v7 (2026-11-11)"
    assert stated_date("2026-09-30-plan.md", head, "2026-11-19T15:33:50+00:00") == {
        "date": "2026-11-12", "source": "updated"}
    assert stated_date("x.md", "**Last updated:** 2026-11-20\nbody")["date"] == "2026-11-20"


def test_title_then_filename_then_upload_date():
    assert stated_date("notes.md", "Test results, 2026-11-11 to 2026-11-19\nbody") == {
        "date": "2026-11-19", "source": "title"}
    assert stated_date("2026-11-18-chief-hld.md", "Chief design\nno dates here") == {
        "date": "2026-11-18", "source": "filename"}
    assert stated_date("README.md", "Readme\nbody", "2026-11-19T15:33:50+00:00") == {
        "date": "2026-11-19", "source": "saved"}
    assert stated_date("README.md", "Readme\nbody") is None


def test_impossible_dates_and_longer_numbers_are_not_dates():
    assert stated_date("v2026-13-45.md", "Build 12026-11-19\nbody") is None


def match(document_id, date, status="answers", score=4.0):
    return {"document_id": document_id, "version": "v1", "filename": f"{document_id}.md",
            "dated": {"date": date, "source": "updated"},
            "answer_check": {"status": status, "score": score, "evidence_id": f"{document_id}:v1:t1"}}


def test_newer_lists_later_answering_files_newest_first():
    matches = [match("plan", "2026-11-18", score=6.0), match("old", "2026-11-01"),
               match("status", "2026-11-19"), match("later", "2026-11-25", status="related"),
               match("review", "2026-11-20", score=3.1)]
    answer = {"status": "answered", "document_id": "plan", "version": "v1", "evidence_id": "plan:v1:t1"}
    assert [(n["document_id"], n["date"]) for n in pointer.newer(matches, answer)] == [
        ("review", "2026-11-20"), ("status", "2026-11-19")]
    assert pointer.newer(matches, {"status": "not_found"}) == []
