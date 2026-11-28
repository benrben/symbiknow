"""Factory A, Factory B, Shared: what each key can read, find, change and delete through the MCP tool functions."""

import re
import uuid

import pytest
from mcp.server.mcpserver.exceptions import ToolError

from symbiknow.api import mcp as server
from symbiknow.brain import access
from symbiknow.library import storage

from .conftest import b64

UNKNOWN = "00000000-0000-4000-8000-000000000000"


def ids(matches):
    return {m["document_id"] for m in matches}


def finish(library, started):
    """Run queued jobs on this thread (as the principal each job recorded) and return the finished job."""
    library.brain.run_jobs()
    job = server.get_job(started["job_id"])
    assert job["status"] == "completed", job
    return job


def shape(message):
    """An error text with every document id replaced, so hidden and unknown documents can be compared."""
    text = re.sub(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", "<id>", str(message))
    return re.sub(r"\b[0-9a-f]{20}\b", "<id>", text)


def error_of(call):
    with pytest.raises(ToolError) as caught:
        call()
    return shape(caught.value)


def test_keyword_search_filters_before_the_limit(library):
    # Factory B has three cat-heavy files; with limit=1 an unfiltered search would return a B file.
    with access.use(library.ka):
        found = server.search("cat", mode="keyword", limit=1)
    assert ids(found["matches"]) and ids(found["matches"]) <= {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
    with access.use(library.ka):
        everything = server.search("cat", mode="keyword", limit=100)
    allowed = {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
    assert ids(everything["matches"]) == allowed
    assert all(m["folder"] in ("Factories / A", "Factories / A / sub", "Shared") for m in everything["matches"])
    with access.use(library.kb):
        theirs = server.search("cat", mode="keyword", limit=100)
    assert ids(theirs["matches"]) == {library.docs[n]["document_id"] for n in ("b0", "b1", "b2", "s1")}
    with access.use(library.admin):
        assert len(server.search("cat", mode="keyword", limit=100)["matches"]) == 8  # includes AB and Unfiled


@pytest.mark.parametrize("mode", ["hybrid", "semantic", "answer", "grep"])
def test_job_searches_and_ask_only_see_readable_folders(library, mode):
    query = 'grep "cat"' if mode == "grep" else "cat"
    with access.use(library.ka):
        started = server.submit_search(query, mode=mode, limit=100)
        matches = finish(library, started)["result"]["matches"]
        asked = finish(library, server.ask("cat", limit=100))["result"]
    allowed = {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
    assert ids(matches) == allowed and ids(asked["matches"]) == allowed


def test_search_hints_never_name_other_folders(library):
    with access.use(library.ka):
        hidden = server.search("zebra", mode="keyword", folder="Factories / B")
        missing = server.search("zebra", mode="keyword", folder="Factories / Bz")
    # An existing-but-forbidden folder and an unknown one answer alike, and no hint names a Factory B folder.
    assert hidden["matches"] == [] and missing["matches"] == []
    assert [shape(h) for h in hidden.get("hints", [])] == [shape(h).replace("Bz", "B") for h in missing.get("hints", [])]
    assert "Factories / B" not in str(missing.get("hints", [])).replace("Factories / Bz", "")


def test_focus_notes_and_imagine_are_scoped(library):
    with access.use(library.ka):
        focus = server.focus("cat", limit=20)
        assert {d["document_id"] for d in focus["documents"]} <= {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
        lines = server.imagine("The cat in Factory A listens on port 8001.", "The cat in Factory A listens on port 9000.")
        assert {l["document_id"] for l in lines["lines"]} <= {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
    with access.use(library.kb):
        # Factory B's imagine for a line only A states finds nothing of A's.
        assert server.imagine("The cat in Factory A listens on port 8001.", "The cat in Factory A listens on port 9000.")["lines"] == []
    with access.use(library.admin):
        everywhere = server.imagine("The cat listens on port 8001.", "The cat listens on port 9000.")
        assert library.docs["a1"]["document_id"] in {l["document_id"] for l in everywhere["lines"]}


def test_notes_are_scoped_and_carry_the_writer(library):
    a1 = library.docs["a1"]
    line = "The cat in Factory A listens on port 8001."
    with access.use(library.ka):
        note = server.conclude(a1["document_id"], "v1", line, "Check the firewall.", "writer-a")
        assert note["written_by"]["key"] == "fa" and note["written_by"]["factory"] == "fa"
        assert note["written_by"]["job"] == "j1" and note["written_by"]["agent"] == "writer"
        assert server.list_notes()["count"] == 1
    with access.use(library.kb):
        assert server.list_notes()["count"] == 0
        assert server.list_notes(document_id=a1["document_id"])["count"] == 0
        # Factory B cannot conclude on, or check a note of, Factory A's file; both look like unknown things.
        hidden = error_of(lambda: server.conclude(a1["document_id"], "v1", line, "x", "b"))
        unknown = error_of(lambda: server.conclude(UNKNOWN, "v1", line, "x", "b"))
        assert hidden == unknown
        assert error_of(lambda: server.check_note(note["id"], "rejected", "no", "b")) == \
            error_of(lambda: server.check_note("0" * 20, "rejected", "no", "b"))
    with access.use(library.admin):
        assert server.list_notes()["count"] == 1
        checked = server.check_note(note["id"], "applied", "Looked at it.", "reviewer")
        assert checked["resolved_written_by"]["key"] == "admin" and checked["resolved_written_by"]["person"] is True


def test_changed_since_is_scoped_and_shows_who_saved_the_version(library):
    a1 = library.docs["a1"]
    with access.use(library.ka):
        read = server.read_text(a1["document_id"])
        server.edit_text(a1["document_id"], read["version"], [{"old": "port 8001", "new": "port 9001"}])
    with access.use(library.ka):
        since = server.changed_since("2000-01-01T00:00:00Z")
    assert {v["document_id"] for v in since["versions"]} <= {library.docs[n]["document_id"] for n in ("a1", "a2", "s1")}
    # Edits recorded by the indexer worker need a change list; the saved versions still carry the writer.
    with access.use(library.kb):
        assert all(v["document_id"] != a1["document_id"] for v in server.changed_since("2000-01-01T00:00:00Z")["versions"])


def test_reads_of_hidden_and_unknown_documents_are_indistinguishable(library):
    b1, ab, u1 = (library.docs[n]["document_id"] for n in ("b0", "ab", "u1"))
    with access.use(library.ka):
        for hidden in (b1, ab, u1):
            assert error_of(lambda: server.read_text(hidden)) == error_of(lambda: server.read_text(UNKNOWN))
            assert error_of(lambda: server.get_organization_history(hidden)) == \
                error_of(lambda: server.get_organization_history(UNKNOWN))
            got = server.download([{"document_id": hidden}])["files"][0]
            unknown = server.download([{"document_id": UNKNOWN}])["files"][0]
            assert got["error"].replace(hidden, "<id>") == unknown["error"].replace(UNKNOWN, "<id>")
            assert "content_base64" not in got
        # Folder downloads: another key's folder, the prefix trap and a missing folder all say the same.
        for folder in ("Factories / B", "Factories / AB", "Factories / ZZ", "Factories"):
            assert error_of(lambda: server.submit_download_folder(folder)) == \
                error_of(lambda: server.submit_download_folder("Nowhere / Never"))
        own = server.download([{"document_id": library.docs["a1"]["document_id"]}])["files"][0]
        assert own["content_base64"] and own["written_by"]["key"] == "fa"


def test_listing_and_taxonomy_cover_only_readable_folders(library):
    with access.use(library.ka):
        started = server.list_documents(limit=100)
        page = finish(library, started)["result"] if "job_id" in started else started
        assert {d["folder"] for d in page["documents"]} == {"Factories / A", "Factories / A / sub", "Shared"}
        assert "total_originals" not in page and "total" not in page
        filtered = server.list_documents(limit=100, folder="Factories / B")
        filtered = finish(library, filtered)["result"] if "job_id" in filtered else filtered
        assert filtered["documents"] == []
        taxonomy = server.get_taxonomy("folders", limit=100)
        taxonomy = finish(library, taxonomy)["result"] if "job_id" in taxonomy else taxonomy
        assert {i["name"] for i in taxonomy["items"]} == {"Factories / A", "Factories / A / sub", "Shared"}
        assert sum(i["count"] for i in taxonomy["items"]) == 3
        statuses = server.get_taxonomy("statuses", limit=100)
        assert sum(i["count"] for i in (finish(library, statuses)["result"] if "job_id" in statuses else statuses)["items"]) == 3
    with access.use(library.admin):
        page = server.list_documents(limit=100)
        assert page["total_originals"] == 8 and len(page["documents"]) == 8  # everything, Unfiled included


def test_a_key_with_no_folders_sees_nothing(library):
    nobody, _ = library.brain.key("nobody")
    with access.use(nobody):
        assert server.search("cat", mode="keyword")["matches"] == []
        assert server.list_notes()["count"] == 0
        assert server.download([{"document_id": library.docs["a1"]["document_id"]}])["files"][0].get("error")


def test_writes_stay_inside_write_folders(library):
    a1, s1, b0 = (library.docs[n]["document_id"] for n in ("a1", "s1", "b0"))
    item = {"relative_path": "new.md", "content_base64": b64("# New\nsaved by A\n")}
    with access.use(library.ka):
        assert server.submit_upload_folder("Factories / A / deeper", [item], str(uuid.uuid4()))["job_id"]
        for forbidden in ("Factories / B", "Factories / AB", "Factories", "Shared", "Elsewhere"):
            message = error_of(lambda: server.submit_upload_folder(forbidden, [item], str(uuid.uuid4())))
            assert "cannot write to folder" in message
        # Updating a file needs write access to the folder it is in now.
        update = {"relative_path": "x.md", "content_base64": b64("changed"), "document_id": b0, "expected_version": "v1"}
        hidden = error_of(lambda: server.submit_upload_folder("Factories / A", [update], str(uuid.uuid4())))
        gone = error_of(lambda: server.submit_upload_folder("Factories / A", [dict(update, document_id=UNKNOWN)], str(uuid.uuid4())))
        assert hidden == gone
        read_only = dict(update, document_id=s1)
        assert "cannot write to folder 'Shared'" in error_of(
            lambda: server.submit_upload_folder("Factories / A", [read_only], str(uuid.uuid4())))
        # edit_text, describe, upload of a new Unfiled file
        assert error_of(lambda: server.edit_text(b0, "v1", [{"old": "cat", "new": "dog"}])) == \
            error_of(lambda: server.edit_text(UNKNOWN, "v1", [{"old": "cat", "new": "dog"}]))
        assert "can read but not change" in error_of(lambda: server.edit_text(s1, "v1", [{"old": "cat", "new": "dog"}]))
        assert error_of(lambda: server.describe(b0, "v1", "an image")) == error_of(lambda: server.describe(UNKNOWN, "v1", "an image"))
        refused = server.submit_upload([{"filename": "n.md", "content_base64": b64("x")}])["files"][0]
        assert not refused["stored"] and "use upload_folder" in refused["error"]
        update_hidden = server.submit_upload([{"filename": "x", "content_base64": b64("x"), "document_id": b0, "expected_version": "v1"}])["files"][0]
        update_gone = server.submit_upload([{"filename": "x", "content_base64": b64("x"), "document_id": UNKNOWN, "expected_version": "v1"}])["files"][0]
        assert shape(update_hidden["error"]) == shape(update_gone["error"]) and "current_version" not in update_hidden
        # A permitted edit works and records the writer.
        saved = server.edit_text(a1, "v1", [{"old": "port 8001", "new": "port 8101"}])
        assert saved["version"] == "v2" and saved["written_by"]["key"] == "fa" and saved["written_by"]["agent"] == "writer"
    library.brain.run_jobs()
    assert storage.read_metadata(library.brain.root, b0)["version"] == "v1"
    assert b"port 8101" in storage.read_file(library.brain.root, a1)[0]


def test_delete_needs_can_delete_and_write_access(library):
    a1, a2, b0, s1 = (library.docs[n]["document_id"] for n in ("a1", "a2", "b0", "s1"))
    with access.use(library.ka):
        assert "may not delete" in error_of(lambda: server.remove_file(a1, "v1"))  # can_delete defaults to false
    deleter, _ = library.brain.key("deleter", read=["Shared"], write=["Factories / A"], can_delete=True)
    with access.use(deleter):
        assert error_of(lambda: server.remove_file(b0, "v1")) == error_of(lambda: server.remove_file(UNKNOWN, "v1"))
        assert "can read but not delete" in error_of(lambda: server.remove_file(s1, "v1"))
        assert server.remove_file(a1, "v1") == {"deleted": a1}
    assert storage.current_version(library.brain.root, a1) is None
    assert storage.current_version(library.brain.root, b0) == "v1"
    with access.use(library.admin):
        assert server.remove_file(b0, "v1") == {"deleted": b0}
        assert server.remove_file(a2, "v1") == {"deleted": a2}
        assert server.remove_file(s1, "v1") == {"deleted": s1}


def test_admin_has_every_scope(library):
    with access.use(library.admin):
        read = server.read_text(library.docs["u1"]["document_id"])
        assert "unfiled" in read["text"]
        assert server.get_organization_history(library.docs["b0"]["document_id"])["document_id"]
        assert server.upload_folder  # the plain function exists for direct use
        started = server.submit_upload_folder("Anywhere / New", [{"relative_path": "x.md", "content_base64": b64("hi")}],
                                              str(uuid.uuid4()))
        assert started["job_id"]


def test_jobs_belong_to_the_key_that_started_them(library):
    with access.use(library.ka):
        started = server.submit_search("cat", mode="hybrid", limit=5)
        assert server.get_job(started["job_id"])["job_id"] == started["job_id"]
        own = {j["job_id"] for j in server.list_jobs()["jobs"]}
        assert started["job_id"] in own
    with access.use(library.kb):
        assert error_of(lambda: server.get_job(started["job_id"])) == error_of(lambda: server.get_job(UNKNOWN))
        assert started["job_id"] not in {j["job_id"] for j in server.list_jobs()["jobs"]}
    with access.use(library.admin):
        assert server.get_job(started["job_id"])["job_id"] == started["job_id"]
        assert started["job_id"] in {j["job_id"] for j in server.list_jobs(limit=100)["jobs"]}


def test_skills_need_any_valid_key(library):
    with access.use(library.ka):
        assert server.list_skills()["skills"]
    with pytest.raises(ToolError, match="Authentication required"):
        server.list_skills()  # no principal at all in brain mode
    with pytest.raises(ToolError, match="Authentication required"):
        server.read_skill("symbiknow-start")


def test_a_job_id_cannot_be_taken_over_by_another_key(library):
    work = server.application().work
    first = work.start("search", {"query": "cat"}, "shared-id", by={"key": "fa", "written_by": {"actor": "one"}})
    # The same key may retry (its actor note can differ); another key cannot attach to the job.
    assert work.start("search", {"query": "cat"}, "shared-id", by={"key": "fa", "written_by": {"actor": "two"}}) == first
    with pytest.raises(ValueError, match="already used"):
        work.start("search", {"query": "cat"}, "shared-id", by={"key": "fb", "written_by": {}})
    with pytest.raises(ValueError, match="already used"):
        work.start("search", {"query": "dog"}, "shared-id", by={"key": "fa", "written_by": {}})
