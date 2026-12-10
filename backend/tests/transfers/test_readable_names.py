"""A new note that arrives under a machine-made name is saved under its own title (issue FA #162)."""
import base64
import uuid

import pytest

from symbiknow.core.application import ApplicationContext
from symbiknow.library import storage
from symbiknow.transfers import folders, names

OPAQUE = "2026-11-27-01a21d42-c02.md"


@pytest.fixture
def context(tmp_path):
    return ApplicationContext(tmp_path)


def item(text, filename=OPAQUE, **more):
    return dict(filename=filename, content_base64=base64.b64encode(text.encode()).decode(), **more)


def upload(context, text, filename=OPAQUE, **more):
    return context.transfers.upload([item(text, filename, **more)])["files"][0]


@pytest.mark.parametrize("name", [
    "2026-11-27-01a21d42-c02.md", "2026-11-29-01a2276e-a14.md", "01a21d42.md", "01a22693-c1.txt",
    "2026-12-01_0192a3b4c5d6.md", "0192a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b.md",
])
def test_machine_names_are_recognised(name):
    assert names.is_opaque(name)


@pytest.mark.parametrize("name", [
    "preferences.md", "digest.md", "lessons-on-trial.md", "job-summary-2026-12-08-fix-issue-142-ab12cd.md",
    "2026-12-09.md", "20261127.md", "deadbeef.md", "launch-video-factory - lessons.md", "01a21d42.pdf", "report-2026.md",
])
def test_chosen_names_are_left_alone(name):
    assert not names.is_opaque(name)


@pytest.mark.parametrize("text,title", [
    ("# launch-video-factory: lessons\n\nBody.", "launch-video-factory - lessons"),
    ("# 2026-12-08 · Fix issue 142\n\nBody.", "Fix issue 142"),
    ("---\ntitle: 'Weekly review'\n---\n# Other\n", "Weekly review"),
    ("<!-- brain -->\n\nAlways use the staging key. Then more words.", "Always use the staging key. Then more words"),
    ("```\ncode\n```\n## **Bold** [link](http://x.y) heading", "Bold link heading"),
    ("a" * 200 + " tail", None),
    ("First plain line here\n\n# A later heading", "First plain line here"),
    ("<!-- brain: note -->\n\n# The heading", "The heading"),
    ("<!--\nmany lines\n-->\nThen the line", "Then the line"),
    ("# !!!\n\nReal line after an empty heading", "Real line after an empty heading"),
    ("# Launch\u202e lessons\u200b now\ufeff", "Launch lessons now"),
])
def test_title_of(text, title):
    got = names.title_of(text)
    if title is None:
        assert got is None or len(got) <= names.MAX_TITLE
    else:
        assert got == title


def test_no_usable_title():
    assert names.title_of("\n\n   \n---\n|a|b|\n") is None
    assert names.title_of("!!! ???") is None


def test_new_note_gets_a_readable_name_and_keeps_the_old_one(context):
    saved = upload(context, "# Launch video: lessons\n\nUse the staging key.\n")
    assert saved["stored"] and saved["filename"] == "Launch video - lessons.md"
    assert saved["renamed_from"] == OPAQUE
    assert storage.read_metadata(context.DATA_DIR, saved["document_id"])["source"] == "original name: " + OPAQUE


def test_the_callers_own_source_is_kept(context):
    saved = upload(context, "# Plan\n\nText.\n", source="factory-anything:brain-member")
    assert saved["source"] == "factory-anything:brain-member · original name: " + OPAQUE


def test_a_second_note_with_the_same_title_is_numbered(context):
    first = upload(context, "# Lessons\n\nOne.\n")
    second = upload(context, "# Lessons\n\nTwo.\n", "2026-11-28-01a21d43-c03.md")
    third = upload(context, "# Lessons\n\nThree.\n", "2026-11-28-01a21d44-c04.md")
    assert [first["filename"], second["filename"], third["filename"]] == ["Lessons.md", "Lessons (2).md", "Lessons (3).md"]


def test_chosen_names_and_updates_are_never_renamed(context):
    kept = upload(context, "# Title\n\nText.\n", "digest.md")
    assert kept["filename"] == "digest.md" and "renamed_from" not in kept
    update = context.transfers.upload([item("# New\n\nText.\n", OPAQUE, document_id=kept["document_id"],
                                            expected_version="v1")])["files"][0]
    assert update["filename"] == OPAQUE and update["version"] == "v2"


def test_a_note_without_a_title_keeps_its_name(context):
    assert upload(context, "\n\n")["filename"] == OPAQUE


def test_other_file_kinds_keep_their_name(context):
    assert upload(context, "a,b\n1,2\n", "2026-11-27-01a21d42-c02.csv")["filename"] == "2026-11-27-01a21d42-c02.csv"


def test_a_retry_with_the_same_request_gets_the_same_name(context):
    request = str(uuid.uuid4())
    first = upload(context, "# Retry me\n\nText.\n", request_id=request)
    again = upload(context, "# Retry me\n\nText.\n", request_id=request)
    assert first["filename"] == again["filename"] == "Retry me.md"
    assert first["document_id"] == again["document_id"] and again["version"] == "v1"


def test_a_chunked_upload_is_named_when_it_commits(context):
    text = "# Chunked note\n\n" + "word " * 50
    data = text.encode()
    request = str(uuid.uuid4())
    import hashlib

    digest = hashlib.sha256(data).hexdigest()
    first = context.transfers.upload([dict(item(text[:30]), content_base64=base64.b64encode(data[:30]).decode(),
                                           request_id=request, offset=0, total_size=len(data), sha256=digest)])
    assert not first["files"][0]["stored"]
    done = context.transfers.upload([dict(item(""), content_base64=base64.b64encode(data[30:]).decode(),
                                          request_id=request, offset=30, total_size=len(data), sha256=digest,
                                          final=True)])["files"][0]
    assert done["stored"] and done["filename"] == "Chunked note.md" and done["renamed_from"] == OPAQUE


def test_a_note_saved_into_a_folder_is_named_and_filed(context):
    result = folders.upload_folder("Factories / Launch", [dict(
        relative_path=OPAQUE, mime_type="text/markdown",
        content_base64=base64.b64encode(b"# Launch lessons\n\nText.\n").decode())], str(uuid.uuid4()), context=context)
    file = result["files"][0]
    assert result["complete"] and file["folder_assigned"] and file["folder"] == "Factories / Launch"
    assert file["filename"] == "Launch lessons.md" and file["relative_path"] == OPAQUE
    again = folders.upload_folder("Factories / Launch", [dict(
        relative_path=OPAQUE, mime_type="text/markdown",
        content_base64=base64.b64encode(b"# Launch lessons\n\nText.\n").decode())], result["request_id"], context=context)
    assert again["files"][0]["document_id"] == file["document_id"] and again["files"][0]["filename"] == "Launch lessons.md"


@pytest.mark.parametrize("heading", ["Digest", "digest", "# x", "Preferences", "Lessons on trial", "lessons-on-trial",
                                     "Manager notes", "manager-notes-2", "Job summary - Fix 142", "job-summary-2026"])
def test_a_title_never_takes_a_name_factory_anything_looks_up(context, heading):
    text = heading if heading != "# x" else "Digest"
    saved = upload(context, f"# {text}\n\nBody.\n")
    assert saved["filename"] == f"{names.title_of('# ' + text)} (note).md"
    assert saved["renamed_from"] == OPAQUE


def test_a_reserved_check_leaves_ordinary_titles_alone():
    assert not names.reserved("Digest of the week") and not names.reserved("Notes from the manager")
    assert names.reserved("DIGEST") and names.reserved("Job Summary")


def test_keep_name_keeps_the_name(context):
    saved = upload(context, "# A title\n\nBody.\n", keep_name=True)
    assert saved["filename"] == OPAQUE and "renamed_from" not in saved


def test_keep_name_holds_for_a_chunked_upload_and_a_folder(context):
    import hashlib

    data = b"# Chunked keep\n\n" + b"word " * 40
    digest, request = hashlib.sha256(data).hexdigest(), str(uuid.uuid4())
    for offset, part, final in ((0, data[:20], False), (20, data[20:], True)):
        done = context.transfers.upload([dict(filename=OPAQUE, content_base64=base64.b64encode(part).decode(),
                                              request_id=request, offset=offset, total_size=len(data), sha256=digest,
                                              final=final, keep_name=True)])["files"][0]
    assert done["stored"] and done["filename"] == OPAQUE
    result = folders.upload_folder("Factories / Launch", [dict(
        relative_path=OPAQUE, keep_name=True, content_base64=base64.b64encode(b"# Folder keep\n").decode())],
        str(uuid.uuid4()), context=context)
    assert result["files"][0]["filename"] == OPAQUE


def test_a_name_with_a_folder_part_is_left_alone(context):
    assert not names.is_opaque("notes/" + OPAQUE)
    assert upload(context, "# Title\n", "notes/" + OPAQUE)["filename"] == "notes/" + OPAQUE


def test_a_retry_after_a_newer_version_still_gets_the_first_name(context):
    request = str(uuid.uuid4())
    first = upload(context, "# Retry me\n\nText.\n", request_id=request)
    update = context.transfers.upload([item("# Changed\n", "changed-name.md", document_id=first["document_id"],
                                            expected_version="v1")])["files"][0]
    assert update["version"] == "v2" and update["filename"] == "changed-name.md"
    again = upload(context, "# Retry me\n\nText.\n", request_id=request)
    assert again["stored"] and again["version"] == "v1" and again["filename"] == "Retry me.md"
    assert again["document_id"] == first["document_id"]


def test_the_version_a_request_made_is_found_by_its_receipt(context):
    request = str(uuid.uuid4())
    saved = upload(context, "# Receipt\n", request_id=request)
    found = storage.request_version(context.DATA_DIR, saved["document_id"], request)
    assert found["version"] == "v1" and found["filename"] == "Receipt.md"
    assert storage.request_version(context.DATA_DIR, saved["document_id"], str(uuid.uuid4())) is None
