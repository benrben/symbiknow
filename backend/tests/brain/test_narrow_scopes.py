"""Keys narrower than a Factory folder, keys that may delete, and keys that read a folder they cannot write."""

import asyncio
import json
import uuid

import pytest

from symbiknow.api import mcp as server
from symbiknow.brain import access
from symbiknow.library import storage

from .conftest import b64
from .test_http import call, create_key, session
from .test_isolation import UNKNOWN, error_of, finish, ids, shape

LESSONS = "Factories / A / Lessons"


def add(library, name, folder, filename, text):
    library.docs[name] = library.brain.put(folder, filename, text, by=library.admin)
    return library.docs[name]["document_id"]


def doc(library, name):
    return library.docs[name]["document_id"]


def deeper_library(library):
    """The Factory A folder gets a Lessons subfolder (and one below it), a Notes sibling and a prefix-trap sibling."""
    add(library, "lesson", LESSONS, "lesson.md", "# Lesson\nThe cat lesson: check the port first.\n")
    add(library, "deep", LESSONS + " / Deeper", "deep.md", "# Deeper\nThe cat lesson goes deeper.\n")
    add(library, "notes", "Factories / A / Notes", "notes.md", "# Notes\nThe cat notes are private to the Notes folder.\n")
    add(library, "trap", "Factories / A / LessonsX", "trap.md", "# Trap\nThe cat in a folder that only looks like Lessons.\n")
    return library


@pytest.fixture
def deep(library):
    """The deeper library, ready before the server starts (so the test thread, not the server, runs the jobs)."""
    return deeper_library(library)


# --- (a) a key narrower than a Factory folder ---------------------------------------------------------------------


def test_a_subfolder_key_works_inside_its_folder_and_below_but_not_above_or_beside(library):
    deeper_library(library)
    narrow, _ = library.brain.key("lessons", read=[LESSONS], write=[LESSONS], actor="factory=fa; agent=lessons")
    inside = {doc(library, n) for n in ("lesson", "deep")}
    outside = {n for n in ("a1", "a2", "notes", "trap", "ab", "b0", "s1", "u1")}

    with access.use(narrow):
        # Finding: keyword search, with and without a folder filter, shows only the subfolder and what is below it.
        assert ids(server.search("cat", mode="keyword", limit=100)["matches"]) == inside
        for folder in ("Factories / A", "Factories / A / Notes", "Factories"):
            assert ids(server.search("cat", mode="keyword", limit=100, folder=folder)["matches"]) <= inside
        assert ids(server.search("cat", mode="keyword", limit=100, folder=LESSONS + " / Deeper")["matches"]) == {doc(library, "deep")}
        # Hybrid search and Ask run as jobs; the key's scope follows them into the worker.
        started = server.submit_search("cat", mode="hybrid", limit=100)
        assert ids(finish(library, started)["result"]["matches"]) == inside
        assert ids(finish(library, server.ask("cat", limit=100))["result"]["matches"]) == inside

        # Reading: the parent, the sibling, the prefix-trap folder and every other folder look like missing files.
        for name in ("a1", "a2", "notes", "trap", "ab", "b0", "s1", "u1"):
            hidden = doc(library, name)
            assert error_of(lambda: server.read_text(hidden)) == error_of(lambda: server.read_text(UNKNOWN))
            assert error_of(lambda: server.get_organization_history(hidden)) == \
                error_of(lambda: server.get_organization_history(UNKNOWN))
            got = server.download([{"document_id": hidden}])["files"][0]
            assert "content_base64" not in got and got["error"].replace(hidden, "<id>") == \
                server.download([{"document_id": UNKNOWN}])["files"][0]["error"].replace(UNKNOWN, "<id>")
        for name in ("lesson", "deep"):
            assert "cat" in server.read_text(doc(library, name))["text"]
        for folder in ("Factories / A", "Factories / A / Notes", "Factories / A / LessonsX", "Factories"):
            assert error_of(lambda: server.submit_download_folder(folder)) == \
                error_of(lambda: server.submit_download_folder("Nowhere / Never"))
        assert server.submit_download_folder(LESSONS)["job_id"]

        # Listing and the folder taxonomy show only the subfolder tree.
        listed = server.list_documents(limit=100)
        listed = finish(library, listed)["result"] if "job_id" in listed else listed
        assert {d["folder"] for d in listed["documents"]} == {LESSONS, LESSONS + " / Deeper"}
        taxonomy = server.get_taxonomy("folders", limit=100)
        taxonomy = finish(library, taxonomy)["result"] if "job_id" in taxonomy else taxonomy
        assert {i["name"] for i in taxonomy["items"]} == {LESSONS, LESSONS + " / Deeper"}

        # Writing: the parent, the sibling, the prefix trap and everything else are refused; the subtree is not.
        item = {"relative_path": "more.md", "content_base64": b64("# More\nwritten by the narrow key\n")}
        for forbidden in ("Factories / A", "Factories / A / Notes", "Factories / A / LessonsX", "Factories",
                          "Factories / B", "Shared", "Elsewhere"):
            assert "cannot write to folder" in error_of(
                lambda: server.submit_upload_folder(forbidden, [item], str(uuid.uuid4()))), forbidden
        assert server.submit_upload_folder(LESSONS, [item], str(uuid.uuid4()))["job_id"]
        assert server.submit_upload_folder(LESSONS + " / Deeper / Still", [item], str(uuid.uuid4()))["job_id"]
        # A relative path with a folder in it still lands below the destination, never beside it.
        nested = {"relative_path": "x/y.md", "content_base64": b64("# Nested\nbelow\n")}
        assert server.submit_upload_folder(LESSONS, [nested], str(uuid.uuid4()))["job_id"]
        # Updating a file in the parent or a sibling by id is refused like a missing file; plain upload of a new file too.
        for name in ("a1", "notes", "trap"):
            update = {"relative_path": "x.md", "content_base64": b64("changed"), "document_id": doc(library, name),
                      "expected_version": "v1"}
            assert error_of(lambda: server.submit_upload_folder(LESSONS, [update], str(uuid.uuid4()))) == \
                error_of(lambda: server.submit_upload_folder(LESSONS, [dict(update, document_id=UNKNOWN)], str(uuid.uuid4())))
            refused = server.submit_upload([{"filename": "x", "content_base64": b64("x"), "document_id": doc(library, name),
                                             "expected_version": "v1"}])["files"][0]
            assert not refused["stored"] and "current_version" not in refused
        # Editing, describing and noting: parent and sibling look missing; the subfolder and below work.
        for name in ("a1", "a2", "notes", "trap"):
            hidden = doc(library, name)
            assert error_of(lambda: server.edit_text(hidden, "v1", [{"old": "cat", "new": "dog"}])) == \
                error_of(lambda: server.edit_text(UNKNOWN, "v1", [{"old": "cat", "new": "dog"}]))
            assert error_of(lambda: server.describe(hidden, "v1", "an image")) == \
                error_of(lambda: server.describe(UNKNOWN, "v1", "an image"))
            assert error_of(lambda: server.conclude(hidden, "v1", "The cat", "x", "n")) == \
                error_of(lambda: server.conclude(UNKNOWN, "v1", "The cat", "x", "n"))
        assert "may not delete" in error_of(lambda: server.remove_file(doc(library, "lesson"), "v1"))
        note = server.conclude(doc(library, "deep"), "v1", "The cat lesson goes deeper.", "Looks right.", "lessons")
        assert note["written_by"]["key"] == "lessons"
        for name in ("lesson", "deep"):
            saved = server.edit_text(doc(library, name), "v1", [{"old": "cat", "new": "kitten"}])
            assert saved["version"] == "v2" and saved["written_by"]["key"] == "lessons"
            assert saved["written_by"]["agent"] == "lessons"
        assert server.list_notes()["count"] == 1

    library.brain.run_jobs()
    root = library.brain.root
    for name in outside:
        assert storage.current_version(root, doc(library, name)) == "v1"  # nothing outside the subtree was changed
    assert b"kitten" in storage.read_file(root, doc(library, "lesson"))[0]
    assert b"cat notes" in storage.read_file(root, doc(library, "notes"))[0]
    with access.use(library.admin):
        folders = {d["folder"] for d in server.list_documents(limit=100)["documents"]}
    assert "Factories / A / Notes" in folders and LESSONS + " / Deeper / Still" in folders
    assert "Factories / A / x" not in folders and "Factories / A / Lessons / x" in folders


def test_a_subfolder_key_over_real_http(deep, served):
    url = served.url
    secret = create_key(url, name="lessons-http", read_folders=[LESSONS], write_folders=[LESSONS])["key"]
    inside = {doc(served, n) for n in ("lesson", "deep")}

    async def run():
        async with session(url, secret, actor="factory=fa; job=j7; agent=teacher") as client:
            found = await call(client, "search", {"query": "cat", "mode": "keyword", "limit": 100})
            assert {m["document_id"] for m in found["matches"]} == inside
            for name in ("a1", "notes", "trap"):
                assert (await call(client, "read_text", {"document_id": doc(served, name)}))["error"]
            for folder in ("Factories / A", "Factories / A / Notes"):
                refused = await call(client, "upload_folder", {"folder": folder, "request_id": str(uuid.uuid4()),
                                                              "files": [{"relative_path": "x.md", "content_base64": b64("x")}]})
                assert "cannot write to folder" in refused["error"]
            saved = await call(client, "upload_folder", {
                "folder": LESSONS + " / Deeper", "request_id": str(uuid.uuid4()), "wait_seconds": 20,
                "files": [{"relative_path": "fresh.md", "content_base64": b64("# Fresh\nsaved over http\n")}]})
            assert saved["status"] == "completed" and saved["result"]["files"][0]["stored"]
            assert saved["result"]["files"][0]["written_by"]["agent"] == "teacher"
            edited = await call(client, "edit_text", {"document_id": doc(served, "lesson"), "expected_version": "v1",
                                                     "edits": [{"old": "cat", "new": "kitten"}]})
            assert edited["version"] == "v2" and edited["written_by"]["job"] == "j7"
            assert (await call(client, "edit_text", {"document_id": doc(served, "notes"), "expected_version": "v1",
                                                    "edits": [{"old": "cat", "new": "dog"}]}))["error"]

    asyncio.run(run())


# --- (b) a key that may delete ---------------------------------------------------------------------------------


def receipt(library, document_id):
    path = library.brain.root / "temp" / "deleted-documents" / f"{document_id}.json"
    return json.loads(path.read_text())


def test_can_delete_works_in_write_folders_only_and_the_deletion_is_attributed(library):
    deeper_library(library)
    deleter, _ = library.brain.key("sweeper", read=["Shared", "Factories / B"], write=["Factories / A"],
                                   can_delete=True, actor="factory=fa; job=j3; agent=sweeper")
    refused = {n: doc(library, n) for n in ("s1", "b0", "ab", "u1")}  # read-only, outside scope, prefix trap, Unfiled
    with access.use(deleter):
        # Read-only folder: the key can see the file but not delete it. Outside the scope: it looks missing.
        assert "can read but not delete" in error_of(lambda: server.remove_file(refused["s1"], "v1"))
        assert "can read but not delete" in error_of(lambda: server.remove_file(refused["b0"], "v1"))
        for name in ("ab", "u1"):
            assert error_of(lambda: server.remove_file(refused[name], "v1")) == error_of(lambda: server.remove_file(UNKNOWN, "v1"))
        # A wrong version is a clean conflict and deletes nothing.
        assert "Expected v9" in error_of(lambda: server.remove_file(doc(library, "a1"), "v9"))
        assert storage.current_version(library.brain.root, doc(library, "a1")) == "v1"
        # Inside the write folder, at any depth.
        assert server.remove_file(doc(library, "a1"), "v1") == {"deleted": doc(library, "a1")}
        assert server.remove_file(doc(library, "deep"), "v1") == {"deleted": doc(library, "deep")}
        assert server.remove_file(doc(library, "notes"), "v1") == {"deleted": doc(library, "notes")}
        assert server.search("cat", mode="keyword", limit=100)["matches"] and \
            doc(library, "a1") not in ids(server.search("cat", mode="keyword", limit=100)["matches"])
    root = library.brain.root
    for name in refused.values():
        assert storage.current_version(root, name) == "v1"
    for name in ("a1", "deep", "notes"):
        assert storage.current_version(root, doc(library, name)) is None
    # The deletion receipt says which key, Factory, job and agent removed the file.
    saved = receipt(library, doc(library, "a1"))
    assert saved["version"] == "v1" and saved["deleted_by"]["key"] == "sweeper"
    assert saved["deleted_by"]["factory"] == "fa" and saved["deleted_by"]["job"] == "j3" and saved["deleted_by"]["agent"] == "sweeper"


def test_can_delete_needs_write_access_not_just_the_flag(library):
    read_only_deleter, _ = library.brain.key("reader", read=["Factories / A"], can_delete=True)
    narrow_deleter, _ = library.brain.key("narrow", read=[LESSONS], write=[LESSONS], can_delete=True)
    deeper_library(library)
    with access.use(read_only_deleter):
        assert "can read but not delete" in error_of(lambda: server.remove_file(doc(library, "a1"), "v1"))
    with access.use(narrow_deleter):
        for name in ("a1", "notes", "trap"):
            assert error_of(lambda: server.remove_file(doc(library, name), "v1")) == \
                error_of(lambda: server.remove_file(UNKNOWN, "v1"))
        assert server.remove_file(doc(library, "lesson"), "v1")["deleted"] == doc(library, "lesson")
    assert storage.current_version(library.brain.root, doc(library, "a1")) == "v1"


def test_a_key_without_can_delete_cannot_delete_over_http_and_one_with_it_can(deep, served):
    url = served.url
    plain = create_key(url, name="plain-http", read_folders=[], write_folders=["Factories / A"])["key"]
    sweeper = create_key(url, name="sweeper-http", read_folders=["Shared"], write_folders=["Factories / A"],
                         can_delete=True)["key"]

    async def run():
        async with session(url, plain) as client:
            assert "may not delete" in (await call(client, "remove_file", {"document_id": doc(served, "a1"),
                                                                           "expected_version": "v1"}))["error"]
        async with session(url, sweeper, actor="factory=fa; job=j4; agent=cleaner") as client:
            assert "can read but not delete" in (await call(client, "remove_file", {"document_id": doc(served, "s1"),
                                                                                    "expected_version": "v1"}))["error"]
            gone = await call(client, "remove_file", {"document_id": doc(served, "notes"), "expected_version": "v1"})
            assert gone == {"deleted": doc(served, "notes")}
            missing = await call(client, "remove_file", {"document_id": doc(served, "b0"), "expected_version": "v1"})
            assert shape(missing["error"]) == shape((await call(client, "remove_file", {
                "document_id": UNKNOWN, "expected_version": "v1"}))["error"])

    asyncio.run(run())
    assert receipt(served, doc(served, "notes"))["deleted_by"]["agent"] == "cleaner"
    assert storage.current_version(served.brain.root, doc(served, "s1")) == "v1"


# --- (c) read on one folder, write on another -----------------------------------------------------------------


def test_a_key_that_only_reads_shared_cannot_write_or_edit_there(library):
    s1 = doc(library, "s1")
    with access.use(library.ka):  # reads Shared, writes Factories / A
        assert "cat" in server.read_text(s1)["text"]
        assert s1 in ids(server.search("cat", mode="keyword", limit=100)["matches"])
        item = {"relative_path": "plan.md", "content_base64": b64("# Plan\nsneaky\n")}
        for folder in ("Shared", "Shared / Lessons"):
            assert "cannot write to folder" in error_of(lambda: server.submit_upload_folder(folder, [item], str(uuid.uuid4())))
        assert "can read but not change" in error_of(lambda: server.edit_text(s1, "v1", [{"old": "cat", "new": "dog"}]))
        assert "can read but not change" in error_of(lambda: server.describe(s1, "v1", "an image"))
        assert "can read but not change" in error_of(lambda: server.conclude(s1, "v1", "The shared cat", "x", "a"))
        # Updating the Shared file by id, through either upload tool, even when the destination is its own folder.
        update = {"relative_path": "shared.md", "content_base64": b64("changed"), "document_id": s1, "expected_version": "v1"}
        assert "cannot write to folder 'Shared'" in error_of(
            lambda: server.submit_upload_folder("Factories / A", [update], str(uuid.uuid4())))
        refused = server.submit_upload([{"filename": "shared.md", "content_base64": b64("changed"), "document_id": s1,
                                         "expected_version": "v1"}])["files"][0]
        assert not refused["stored"] and "Shared" in refused["error"]
        # Its own folder still works in the same session.
        assert server.edit_text(doc(library, "a1"), "v1", [{"old": "8001", "new": "8101"}])["version"] == "v2"
    library.brain.run_jobs()
    assert storage.current_version(library.brain.root, s1) == "v1"
    assert b"shared cat" in storage.read_file(library.brain.root, s1)[0]
    with access.use(library.admin):
        page = server.list_documents(limit=100)
        page = finish(library, page)["result"] if "job_id" in page else page
        assert all(d["folder"] != "Shared / Lessons" for d in page["documents"])


def test_the_mixed_key_cannot_write_to_shared_over_real_http(served):
    url = served.url
    secret = create_key(url, name="mixed-http", read_folders=["Shared"], write_folders=["Factories / A"],
                        can_delete=True)["key"]
    s1 = doc(served, "s1")

    async def run():
        async with session(url, secret, actor="factory=fa; agent=mixed") as client:
            assert "cat" in (await call(client, "read_text", {"document_id": s1}))["text"]
            assert "can read but not change" in (await call(client, "edit_text", {
                "document_id": s1, "expected_version": "v1", "edits": [{"old": "cat", "new": "dog"}]}))["error"]
            assert "cannot write to folder" in (await call(client, "upload_folder", {
                "folder": "Shared", "request_id": str(uuid.uuid4()),
                "files": [{"relative_path": "x.md", "content_base64": b64("x")}]}))["error"]
            assert "can read but not delete" in (await call(client, "remove_file", {
                "document_id": s1, "expected_version": "v1"}))["error"]
            ok = await call(client, "edit_text", {"document_id": doc(served, "a1"), "expected_version": "v1",
                                                 "edits": [{"old": "8001", "new": "8101"}]})
            assert ok["version"] == "v2" and ok["written_by"]["agent"] == "mixed"

    asyncio.run(run())
    assert storage.current_version(served.brain.root, s1) == "v1"
