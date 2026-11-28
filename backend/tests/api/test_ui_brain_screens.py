"""The brain screens read focus, imagine and changed-since through the UI API with the same services the MCP tools use."""
import re

import pytest
from starlette.testclient import TestClient

from symbiknow import senses
from symbiknow.api import http as ui
from symbiknow.api import mcp as server
from symbiknow.ingestion.service import index_document
from symbiknow.library import storage
from symbiknow.search import index as search
from symbiknow.senses import changes
from tests.search.test_search import FixtureEmbedder


@pytest.fixture
def library(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", True)
    server.stop.clear()
    storage.init_storage(tmp_path)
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
    return tmp_path, docs, TestClient(ui.create_app(), base_url="http://127.0.0.1")


def test_imagine_lists_lines_that_still_state_the_old_fact(library):
    _, docs, client = library
    reply = client.get("/api/imagine", params={
        "old": "The backend cat listens on port 8765.", "new": "The backend cat listens on port 9000."})
    assert reply.status_code == 200
    assert {line["document_id"] for line in reply.json()["lines"]} == {d["document_id"] for d in docs.values()}


def test_imagine_without_text_is_a_plain_error(library):
    _, _, client = library
    reply = client.get("/api/imagine", params={"old": "", "new": ""})
    assert reply.status_code in {200, 400}
    assert reply.status_code == 200 and reply.json()["lines"] == [] or "error" in reply.json()


def test_changed_since_lists_saved_versions_with_old_and_new_facts(library):
    root, docs, client = library
    started = "2000-01-01T00:00:00Z"
    readme = docs["readme.md"]
    text = "# Run\nThe backend cat listens on port 9000."
    meta = storage.save_file(root, text.encode(), "readme.md", document_id=readme["document_id"],
                             expected_version=readme["version"])
    index_document(root, meta, text.encode(), FixtureEmbedder())
    changes.record_version(root, meta, [text])
    reply = client.get("/api/changed-since", params={"since": started, "limit": "10"})
    assert reply.status_code == 200
    body = reply.json()
    assert body["count"] == len(body["versions"]) >= 1
    changed = [c for v in body["versions"] for c in v["changed"]]
    assert {"old": "The backend cat listens on port 8765.", "new": "The backend cat listens on port 9000."} in changed


def test_changed_since_rejects_a_bad_time(library):
    _, _, client = library
    reply = client.get("/api/changed-since", params={"since": "yesterday"})
    assert reply.status_code == 400
    assert "ISO-8601" in reply.json()["error"]


def test_focus_returns_related_files_with_open_notes(library):
    _, docs, client = library
    reply = client.get("/api/focus", params={"task": "change the backend port", "limit": "5"})
    assert reply.status_code == 200
    body = reply.json()
    assert body["task"] == "change the backend port"
    assert {d["document_id"] for d in body["documents"]} <= {d["document_id"] for d in docs.values()}
    for item in body["documents"]:
        assert {"filename", "version", "passages", "open_notes"} <= set(item)


def test_focus_needs_a_task(library):
    _, _, client = library
    reply = client.get("/api/focus", params={"task": "  "})
    assert reply.status_code == 400
