"""Stored organization publication and retrieval windows against actual isolated OCFL/LanceDB."""

import json

import pytest

from symbiknow.organization import policy as organization
from symbiknow.search import index as search
from symbiknow.api import mcp as server
from symbiknow.library import storage
from symbiknow.api import http as ui
from tests.search.test_search import FixtureEmbedder


def test_revision_publication_manual_override_reference_validation_and_original_hashes(
    tmp_path, monkeypatch
):
    from symbiknow.ingestion.service import index_document
    from symbiknow.organization.edits import edit

    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    storage.init_storage(tmp_path)
    meta = storage.save_file(tmp_path, b"NovaPay keeps every version.", "opaque.txt")
    index_document(tmp_path, meta, b"NovaPay keeps every version.", FixtureEmbedder())
    before = ui.library({})
    rows = search.document_evidence(tmp_path, meta["document_id"], "v1")
    project = organization.project_identity("NovaPay")
    decision = {
        "status": "evaluated",
        "folder": "NovaPay / Storage",
        "canonical_project": project,
        "evidence_ids": [rows[0]["evidence_id"]],
        "links": [],
    }
    search.save_organization(tmp_path, meta["document_id"], "v1", decision)
    after = ui.library({})
    assert before["index_revision"] == after["index_revision"]
    assert before["organization_revision"] != after["organization_revision"]
    assert search.project_roster(tmp_path) == [project]
    edit(
        "move-documents",
        {
            "folder": "Review / Renamed",
            "documents": [{"document_id": meta["document_id"], "expected_version": "v1"}],
        },
    )
    search.save_organization(tmp_path, meta["document_id"], "v1", decision)
    assert search.get_document_status(tmp_path, meta["document_id"])["folder"] == "Review / Renamed"
    assert storage.read_metadata(tmp_path, meta["document_id"])["sha256"] == meta["sha256"]
    with pytest.raises(ValueError, match="evidence"):
        search.save_organization(
            tmp_path, meta["document_id"], "v1", decision | {"evidence_ids": ["invented"]}
        )


def test_document_sampling_reaches_tail_and_query_adds_stored_adjacent_context(tmp_path):
    storage.init_storage(tmp_path)
    meta = storage.save_file(tmp_path, b"fixture", "opaque.txt")
    rows = [
        {
            "chunk_id": f"{meta['document_id']}:v1:t{i}",
            "text": "cat policy" if i == 18 else f"Adjacent context {i} with negation and dates",
            "basis": "text",
            "provenance_json": json.dumps({"page": i + 1}),
            "vector": [1.0, 0.0, 0.1],
        }
        for i in range(20)
    ]
    search.put_chunks(tmp_path, meta, rows, "test-only-fixture")
    search.set_document_status(
        tmp_path, meta, status="indexed", indexed_version="v1", chunk_count=20
    )
    sample = search.document_evidence(tmp_path, meta["document_id"], "v1", limit=3)
    assert len(sample) == 3
    result = search.find_documents(tmp_path, "cat", mode="keyword")
    ids = {r["evidence_id"] for r in result[0]["evidence"]}
    assert {
        f"{meta['document_id']}:v1:t17",
        f"{meta['document_id']}:v1:t18",
        f"{meta['document_id']}:v1:t19",
    } <= ids
