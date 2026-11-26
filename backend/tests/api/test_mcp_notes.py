"""Agents think with the library through MCP: focus, imagine, changed_since, notes, conclude and check_note."""
import re

import pytest
from mcp.server.mcpserver.exceptions import ToolError

from symbiknow import senses
from symbiknow.api import mcp as server
from symbiknow.library import storage
from symbiknow.search import index as search
from symbiknow.senses import changes
from symbiknow.ingestion.service import index_document
from tests.search.test_search import FixtureEmbedder


@pytest.fixture
def library(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setattr(senses, "available", lambda name: name == "change")
    monkeypatch.setattr(senses, "change_scores", lambda pairs, filename=None: [
        4.0 if re.findall(r"\d+", o) != re.findall(r"\d+", n) else -3.0 for o, n in pairs])
    monkeypatch.setattr(search, "get_embedder", lambda: FixtureEmbedder())
    docs = {}
    for name, text in (("readme.md", "# Run\nThe backend cat listens on port 8765."),
                       ("setup.md", "# Setup\nOpen http://127.0.0.1:8765 so the cat backend answers.")):
        meta = storage.save_file(tmp_path, text.encode(), name)
        index_document(tmp_path, meta, text.encode(), FixtureEmbedder())
        changes.record_version(tmp_path, meta, [text])
        docs[name] = meta
    return tmp_path, docs


def test_brain_tools_over_mcp(library):
    root, docs = library
    plan = server.imagine("The backend cat listens on port 8765.", "The backend cat listens on port 9000.")
    assert {line["document_id"] for line in plan["lines"]} == {d["document_id"] for d in docs.values()}

    started = "2000-01-01T00:00:00Z"
    readme = docs["readme.md"]
    text = "# Run\nThe backend cat listens on port 9000."
    v2 = storage.save_file(root, text.encode(), "readme.md", document_id=readme["document_id"], expected_version="v1")
    changes.record_version(root, v2, [text])
    since = server.changed_since(started)
    assert since["count"] == 1 and since["versions"][0]["changed"] == [
        {"old": "The backend cat listens on port 8765.", "new": "The backend cat listens on port 9000."}]
    assert since["versions"][0]["notes_created"] == 1

    [note] = server.list_notes()["notes"]
    assert note["document_id"] == docs["setup.md"]["document_id"] and note["kind"] == "may_be_outdated"
    assert note["filename"] == "setup.md" and note["mime_type"].startswith("text/")
    assert server.list_notes(document_id=readme["document_id"])["count"] == 0

    focus = server.focus("cat backend port")
    assert any(item["open_notes"] for item in focus["documents"])

    mine = server.conclude(readme["document_id"], "v2", "The backend cat listens on port 9000.",
                           "Check the firewall rule for 9000 too.", "agent-a")
    with pytest.raises(ToolError, match="own note"):
        server.check_note(mine["id"], "applied", "done", "agent-a")
    assert server.check_note(mine["id"], "rejected", "No firewall in this setup.", "agent-b")["status"] == "rejected"
    assert server.check_note(note["id"], "applied", "Updated setup.md to 9000.", "agent-b")["status"] == "applied"
    with pytest.raises(ToolError, match="ISO-8601"):
        server.changed_since("yesterday")
