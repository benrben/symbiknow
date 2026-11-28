"""With brain mode off, Ben's app behaves exactly as before: no auth, no extra fields, no brain routes."""

import uuid

import pytest
from starlette.testclient import TestClient

from symbiknow.api import http as ui
from symbiknow.api import mcp as server
from symbiknow.brain import access
from symbiknow.library import storage
from symbiknow.search import index as search
from tests.search.test_search import FixtureEmbedder

from .conftest import b64


@pytest.fixture
def ben(tmp_path, monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_BRAIN", raising=False)
    monkeypatch.delenv("SYMBIKNOW_BRAIN_ADMIN_TOKEN_FILE", raising=False)
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", True)
    monkeypatch.setattr(search, "get_embedder", lambda: FixtureEmbedder())
    server.stop.clear()
    storage.init_storage(tmp_path)
    return tmp_path


def test_nothing_is_restricted_or_recorded(ben):
    assert not access.enabled() and access.restricted() is None and access.current_written_by() is None
    assert access.readable_roots() is None and access.can_read("anything") and access.can_write("")
    started = server.submit_upload_folder("Any / Folder", [{"relative_path": "a.md", "content_base64": b64("# A\nhi")}],
                                          str(uuid.uuid4()))
    server.application().jobs.process_one()
    job = server.get_job(started["job_id"])
    saved = job["result"]["files"][0]
    assert saved["stored"] and "written_by" not in saved
    assert "written_by" not in storage.read_metadata(ben, saved["document_id"])
    record = server.application().work.get("jobs", started["job_id"])
    assert "by" not in record["payload"]  # job payloads are as before
    assert server.list_skills()["skills"] and server.remove_file(saved["document_id"], "v1") == {"deleted": saved["document_id"]}


def test_ben_app_keeps_its_own_checks_and_has_no_brain_routes(ben):
    client = TestClient(ui.create_app(), base_url="http://127.0.0.1")
    assert client.get("/api/progress").status_code == 200  # no bearer needed
    assert client.post("/brain/keys", json={"name": "x"}, headers={"Authorization": "Bearer t"}).status_code in (404, 405)
    assert client.get("/brain/keys").status_code in (404, 405)
    # LocalProtection: a mutating /api call needs the same-origin Origin and x-symbiknow-ui, a bearer does not help.
    body = {"document_ids": []}
    assert client.post("/api/statuses", json=body).status_code == 403
    assert client.post("/api/statuses", json=body, headers={"Authorization": "Bearer t"}).status_code == 403
    ok = client.post("/api/statuses", json=body, headers={"Origin": "http://127.0.0.1", "X-Symbiknow-UI": "1"})
    assert ok.status_code == 200
    assert client.get("/api/progress", headers={"Host": "evil.example"}).status_code == 403
