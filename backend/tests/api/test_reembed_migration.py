"""Documents indexed by another model (EmbeddingGemma before Eyes) get new vectors through the normal worker."""

from symbiknow.api import mcp as server
from symbiknow.embeddings import runtime
from symbiknow.ingestion import service as ingest
from symbiknow.library import storage
from symbiknow.search import index as search
from tests.search.test_search import FixtureEmbedder


class OldModel(FixtureEmbedder):
    model_id = "google/embeddinggemma-2"


def test_startup_queues_and_worker_reindexes_documents_from_another_model(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    monkeypatch.setattr(server, "retry_ids", set())
    monkeypatch.setattr(server, "status_cache", {})
    server.stop.clear()
    content = b"# Ports\nThe backend listens on port 8765."
    metadata = storage.save_file(tmp_path, content, "ports.md")
    assert ingest.index_document(tmp_path, metadata, content, OldModel())["status"] == "indexed"
    before = storage.list_versions(tmp_path, metadata["document_id"])

    monkeypatch.setattr(runtime, "model_id", lambda: FixtureEmbedder.model_id)
    monkeypatch.setattr(ingest, "get_embedder", lambda: FixtureEmbedder())
    scheduled = []
    monkeypatch.setattr(server.application(), "schedule", scheduled.append)
    # Indexed at its current version: without the re-embed mark the worker would skip it.
    server.reconcile_once([metadata["document_id"]])
    assert search.stale_documents(tmp_path, FixtureEmbedder.model_id) == [metadata["document_id"]]

    server._reembed_stale()
    assert scheduled == [metadata["document_id"]]
    assert server.application().reembed_ids == {metadata["document_id"]}
    server.reconcile_once([metadata["document_id"]])
    assert search.stale_documents(tmp_path, FixtureEmbedder.model_id) == []
    assert server.application().reembed_ids == set()
    assert search.get_document_status(tmp_path, metadata["document_id"])["status"] == "indexed"
    assert storage.list_versions(tmp_path, metadata["document_id"]) == before  # no new version, only new vectors


def test_startup_fills_line_vectors_of_a_library_indexed_before_them(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    server.stop.clear()
    content = b"# Ports\nThe backend listens on port 8765."
    metadata = storage.save_file(tmp_path, content, "ports.md")
    assert ingest.index_document(tmp_path, metadata, content, FixtureEmbedder())["status"] == "indexed"
    revision = search.get_document_status(tmp_path, metadata["document_id"])["evidence_revision"]
    search._table(tmp_path, "chunks").drop_columns(["line_vectors"])  # as written by 0.1.2

    monkeypatch.setattr(runtime, "get_embedder", lambda: FixtureEmbedder())
    server._fill_line_vectors()
    rows = search._table(tmp_path, "chunks").search().select(["line_vectors"]).limit(10).to_list()
    assert [len(row["line_vectors"]) for row in rows] == [1]  # "The backend listens on port 8765."
    assert search.get_document_status(tmp_path, metadata["document_id"])["evidence_revision"] == revision
