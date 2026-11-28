"""Complement structural restore drills with completed jobs and manual placements.

All originals and databases are disposable.
"""
import base64
import shutil
import sqlite3

from symbiknow.core.application import ApplicationContext
from symbiknow.library import storage
from symbiknow.organization import edits, readmodel
from symbiknow.search import index
from tests.search.test_search import FixtureEmbedder, _add


def test_relocated_restore_serves_completed_jobs_and_manual_views(tmp_path, monkeypatch):
    source, restored = tmp_path / "stopped-source", tmp_path / "restored-library"
    context = ApplicationContext(source)
    embedder = FixtureEmbedder()
    monkeypatch.setattr(index, "get_embedder", lambda: embedder)
    archived_bytes = b"Archived Atlas production retention was 10 days."
    archived = storage.save_file(source, archived_bytes, "retention.txt")
    policy = _add(source, embedder, "retention.txt", b"Atlas production retention is 30 days.",
                  document_id=archived["document_id"], expected_version="v1")
    reference = _add(source, embedder, "reference.txt", b"Atlas production retention is 90 days.")
    edits.edit("move-documents", {"folder": "Manual / Retention", "documents": [
        {"document_id": doc["document_id"], "expected_version": doc["version"]}
        for doc in (policy, reference)
    ]}, context)

    completed = context.jobs.start("original-range", {"item": {
        "document_id": policy["document_id"], "version": "v1", "length": 256,
    }}, "completed-before-backup")
    assert context.jobs.process_one()
    stored_job = context.jobs.get(completed["job_id"])
    assert stored_job["status"] == "completed"
    assert base64.b64decode(stored_job["result"]["content_base64"]) == archived_bytes
    before_view = context.library.library({"folder": "Manual / Retention"}).to_wire()
    assert before_view["total"] == 2

    # Work is synchronous and quiescent: no owner/worker runs during the copy.
    # Removing the source proves every restored read uses the relocated library.
    context.jobs.close()
    storage.close_readers()
    index._db.cache_clear()
    shutil.copytree(source, restored)
    shutil.rmtree(source)

    recovered = ApplicationContext(restored)
    recovered.work.recover()
    storage.recover_deletions(restored)
    edits.recover(restored)
    readmodel.initialize(restored)
    actual_job = recovered.jobs.get(completed["job_id"])
    assert actual_job == stored_job
    assert not recovered.jobs.process_one()  # A completed download is not replayed.
    assert base64.b64decode(recovered.transfers.download([{
        "document_id": policy["document_id"], "version": "v1", "length": 256,
    }])["files"][0]["content_base64"]) == archived_bytes

    view = recovered.library.library({"folder": "Manual / Retention"}).to_wire()
    assert view["total"] == 2 and view["library_id"] == before_view["library_id"]
    assert {(doc["document_id"], doc["version"], doc["folder"]) for doc in view["documents"]} == {
        (doc["document_id"], doc["version"], "Manual / Retention") for doc in (policy, reference)
    }
    databases = list(restored.rglob("*.sqlite3"))
    assert {file.name for file in databases} >= {"work.sqlite3", "manual-organization.sqlite3"}
    for file in databases:
        with sqlite3.connect(file) as db:
            assert db.execute("PRAGMA integrity_check").fetchone()[0] == "ok", file
