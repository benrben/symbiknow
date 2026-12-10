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
