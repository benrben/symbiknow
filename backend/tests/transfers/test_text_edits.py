"""read_text and edit_text: agents read and change text files without base64 or resending the whole file."""
import base64

import pytest

from symbiknow.core.application import ApplicationContext
from symbiknow.library import storage

JOURNAL = "# Thoughts: 2026-11\n\nUpdated: 2026-11-26\n\n## 2026-11-26: Side projects\n\n\"Too many side projects.\"\n"


@pytest.fixture
def context(tmp_path):
    return ApplicationContext(tmp_path)


def save(context, content, filename):
    item = {"filename": filename, "content_base64": base64.b64encode(content).decode()}
    return context.transfers.upload([item])["files"][0]


def test_read_text_returns_text_and_version(context):
    first = save(context, JOURNAL.encode(), "thoughts-2026-11.md")
    read = context.transfers.read_text(first["document_id"])
    assert read["text"] == JOURNAL and read["version"] == "v1" and read["document_id"] == first["document_id"]


def test_edit_text_inserts_and_replaces_as_a_new_version(context):
    first = save(context, JOURNAL.encode(), "thoughts-2026-11.md")
    entry = "## 2026-11-27: A rule\n\n\"No new project until one is finished.\"\n\n"
    edited = context.transfers.edit_text(first["document_id"], "v1", [
        {"old": "## 2026-11-26: Side projects", "new": entry + "## 2026-11-26: Side projects"},
        {"old": "Updated: 2026-11-26", "new": "Updated: 2026-11-27"},
    ])
    assert edited["stored"] and edited["version"] == "v2" and edited["filename"] == "thoughts-2026-11.md"
    text = context.transfers.read_text(first["document_id"])["text"]
    assert text.index("A rule") < text.index("Side projects") and "Updated: 2026-11-27" in text
    assert context.transfers.read_text(first["document_id"], "v1")["text"] == JOURNAL


def test_edit_text_refuses_stale_missing_or_ambiguous_text(context):
    first = save(context, JOURNAL.encode(), "thoughts-2026-11.md")
    document_id = first["document_id"]
    with pytest.raises(ValueError, match="occurs 0 times"):
        context.transfers.edit_text(document_id, "v1", [{"old": "not there", "new": "x"}])
    with pytest.raises(ValueError, match="occurs 2 times"):
        context.transfers.edit_text(document_id, "v1", [{"old": "2026-11-26", "new": "x"}])
    with pytest.raises(ValueError, match="nonempty"):
        context.transfers.edit_text(document_id, "v1", [{"old": "", "new": "x"}])
    context.transfers.edit_text(document_id, "v1", [{"old": "Too many", "new": "So many"}])
    with pytest.raises(storage.VersionConflict, match="Expected v1, found v2"):
        context.transfers.edit_text(document_id, "v1", [{"old": "So many", "new": "Too many"}])
    # A failed edit saves nothing.
    assert storage.current_version(context.DATA_DIR, document_id) == "v2"


def test_text_tools_refuse_binary_and_images(context):
    binary = save(context, b"\x89PNG\r\n\x1a\n\x00\x00", "chart.png")
    with pytest.raises(ValueError, match="text files"):
        context.transfers.read_text(binary["document_id"])
    latin = save(context, "caf\xe9".encode("latin-1"), "old.txt")
    with pytest.raises(ValueError, match="not UTF-8"):
        context.transfers.edit_text(latin["document_id"], "v1", [{"old": "caf", "new": "x"}])


def test_retrying_an_edit_with_its_request_id_saves_once(context):
    first = save(context, JOURNAL.encode(), "thoughts-2026-11.md")
    edit = [{"old": "Too many", "new": "So many"}]
    request = "7c9e6679-7425-40de-944b-e07fc1f90ae7"
    once = context.transfers.edit_text(first["document_id"], "v1", edit, request)
    again = context.transfers.edit_text(first["document_id"], "v1", edit, request)
    assert once["version"] == again["version"] == "v2"
