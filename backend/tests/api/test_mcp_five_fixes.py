"""Transport, OCFL and ordering regressions for search and Ask: real SDK parsing, storage and final freshness."""

import asyncio
import copy
import json
import threading
import subprocess
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import pytest
from mcp import Client

from symbiknow.ingestion import service as ingest
from symbiknow.search import index as search
from symbiknow.search import pointer
from symbiknow.api import mcp as server
from symbiknow.library import storage
from symbiknow.search.projection import COMPACT_BYTES, project_search
from tests.search.test_search import FixtureEmbedder


def long_result():
    docs = []
    for i in range(8):
        text = "Versions remain محفوظات unchanged. " * 2000
        docs.append({
            "document_id": str(i), "version": "v1", "filename": f"{i}.md", "retrieval": {"rank": i + 1},
            "answer_check": {"status": "answers", "score": 3.0 - i, "evidence_id": f"{i}:v1:0"},
            "evidence": [{"evidence_id": f"{i}:v1:0", "text": text, "basis": "text"},
                         {"evidence_id": f"{i}:v1:1", "text": "other", "basis": "text"}],
        })
    return {"matches": docs, "status": "ok", "answer": {"status": "answered", "document_id": "0", "version": "v1",
                                                         "evidence_id": "0:v1:0", "score": 3.0}}


def test_compact_projection_keeps_answer_checks_bounded_unicode_bytes_no_duplicate_text():
    full = long_result()
    saved = copy.deepcopy(full)
    compact = project_search(full)
    assert (
        len(json.dumps(compact, ensure_ascii=False, separators=(",", ":")).encode())
        <= COMPACT_BYTES
    )
    assert compact["answer"] == full["answer"]
    for a, b in zip(full["matches"], compact["matches"], strict=True):
        assert a["retrieval"] == b["retrieval"] and a["answer_check"] == b["answer_check"]
        # The passage Pointer chose is the one shown, once, and marked as the answer.
        assert [e["evidence_id"] for e in b["evidence"]] == [a["answer_check"]["evidence_id"]]
        assert b["evidence"][0]["roles"] == ["answer"] and b["evidence"][0]["text"] == a["evidence"][0]["text"]
    assert full == saved and project_search(full, "full") == full


def test_actual_mcp_discovery_schema_json_text_and_full_diagnostics(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", True)
    result = long_result()
    monkeypatch.setattr(server, "search_full", lambda *a: copy.deepcopy(result))

    async def exercise():
        async with Client(server.mcp) as client:
            tools = (await client.list_tools()).tools
            assert {t.name for t in tools} == {
                "upload",
                "download",
                "search",
                "upload_folder",
                "download_folder",
                "remove_file",
                "describe",
                "read_text",
                "edit_text",
                "notes",
                "check_note",
                "conclude",
                "imagine",
                "changed_since",
                "focus",
                "ask",
                "list_documents", "get_taxonomy", "get_organization_history", "list_jobs",
                "get_job", "list_skills", "read_skill",
            }
            schema = next(t.input_schema for t in tools if t.name == "search")
            assert schema["properties"]["detail"]["default"] == "compact"
            assert schema["properties"]["detail"]["enum"] == ["compact", "full"]
            responses = []
            for arguments in ({"query": "Q"}, {"query": "Q", "detail": "full"}):
                response = await client.call_tool("search", {**arguments, "mode": "keyword"})
                assert not response.is_error
                assert json.loads(response.content[0].text) == response.structured_content
                responses.append(response.structured_content)
            assert responses[0]["matches"][0]["answer_check"]["status"] == "answers"
            assert len(responses[1]["matches"][0]["evidence"]) == 2  # full keeps every passage

    asyncio.run(exercise())


def _blocked_pointer(monkeypatch, entered, release):
    """Pointer scoring that waits, so the library can change between retrieval and the final check."""
    real = pointer.score_all

    def slow(query, matches):
        scores = real(query, matches)
        entered.set()
        assert release.wait(5)
        return scores

    monkeypatch.setattr(pointer, "score_all", slow)


@pytest.mark.parametrize(
    "mutation", ["update", "external_update", "delete", "move", "reset", "evidence"]
)
def test_final_freshness_after_pointer_latency_actual_storage(tmp_path, monkeypatch, local_pointer, mutation):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    content = b"The feline cat rests."
    doc = storage.save_file(tmp_path, content, "cat.txt")
    ingest.index_document(tmp_path, doc, content, FixtureEmbedder())
    search.save_organization(
        tmp_path,
        doc["document_id"],
        "v1",
        {"status": "evaluated", "folder": "Project", "groups": []},
    )
    entered, release = threading.Event(), threading.Event()
    _blocked_pointer(monkeypatch, entered, release)
    with ThreadPoolExecutor(max_workers=1) as pool:
        request = pool.submit(
            server.search, "cat", mode="keyword", folder="Project", evaluate=True, detail="full"
        )
        assert entered.wait(3)
        try:
            if mutation == "update":
                storage.save_file(
                    tmp_path, b"New dog head", "cat.txt", document_id=doc["document_id"]
                )
            elif mutation == "external_update":
                subprocess.run(
                    [
                        sys.executable,
                        "-c",
                        "import sys; from symbiknow.library import storage; storage.save_file(sys.argv[1], b'External new head', 'cat.txt', document_id=sys.argv[2])",
                        str(tmp_path),
                        doc["document_id"],
                    ],
                    cwd=Path(__file__).resolve().parents[3],
                    check=True,
                    capture_output=True,
                    timeout=10,
                )
            elif mutation == "delete":
                storage.delete_document(tmp_path, doc["document_id"], "v1")
            elif mutation == "move":
                search.save_organization(
                    tmp_path,
                    doc["document_id"],
                    "v1",
                    {"status": "evaluated", "folder": "Other", "groups": []},
                )
            elif mutation == "reset":
                search.remove_document(tmp_path, doc["document_id"])
            else:
                search.put_chunks(
                    tmp_path,
                    doc,
                    [
                        {
                            "chunk_id": "replacement",
                            "text": "changed cat evidence",
                            "basis": "text",
                            "vector": [1.0, 0.0, 0.1],
                            "provenance_json": "{}",
                        }
                    ],
                    "fixture",
                )
        finally:
            release.set()
        result = request.result(timeout=5)
    # The changed or moved source no longer belongs to the requested scope, so nothing can be answered from it.
    assert result["matches"] == []
    assert result["answer"]["status"] in {"not_found", "unavailable"}
    assert result["answer"].get("document_id") is None
    if mutation == "evidence":
        # Re-extraction invalidates automatic placement before Pointer returns.
        state = search.get_document_status(tmp_path, doc["document_id"])
        assert state["folder"] == "" and state["organization_status"] == "not_evaluated"
    if mutation != "delete":
        assert storage.read_file(tmp_path, doc["document_id"], "v1")[0] == content


def test_answer_whose_passage_changed_after_scoring_is_withdrawn(tmp_path, monkeypatch, local_pointer):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    content = b"The feline cat rests."
    doc = storage.save_file(tmp_path, content, "cat.txt")
    ingest.index_document(tmp_path, doc, content, FixtureEmbedder())
    entered, release = threading.Event(), threading.Event()
    _blocked_pointer(monkeypatch, entered, release)
    with ThreadPoolExecutor(max_workers=1) as pool:
        request = pool.submit(server.search, "feline cat rests", mode="keyword", evaluate=True, detail="full")
        assert entered.wait(3)
        try:
            search.put_chunks(
                tmp_path, doc,
                [{"chunk_id": "replacement", "text": "a different cat sentence", "basis": "text",
                  "vector": [1.0, 0.0, 0.1], "provenance_json": "{}"}],
                "fixture",
            )
        finally:
            release.set()
        result = request.result(timeout=5)
    assert result["answer"]["status"] == "unavailable"
    assert "changed" in result["answer"]["reason"]
    assert all("answer_check" not in match for match in result["matches"])


def test_unchanged_eight_results_actual_rocfl_reads_below_baseline(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    for i in range(8):
        doc = storage.save_file(tmp_path, b"cat history", f"history-{i}.txt")
        ingest.index_document(tmp_path, doc, b"cat history", FixtureEmbedder())
    calls = []
    original = storage._run

    def counted(*args, **kwargs):
        calls.append(args)
        return original(*args, **kwargs)

    monkeypatch.setattr(storage, "_run", counted)
    result = server.search("cat", mode="keyword", limit=8)
    assert len(result["matches"]) == 8
    assert not calls  # Sixteen authoritative identities use two native batches.
    assert result["metrics"]["head_reads"] == 16
    assert result["metrics"]["head_batches"] == result["metrics"]["storage_backend_batches"] == 2


@pytest.mark.parametrize("mutation", ["link_reset", "link_target_update", "link_target_delete"])
def test_relationships_are_refreshed_after_pointer_latency(tmp_path, monkeypatch, local_pointer, mutation):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    source = storage.save_file(tmp_path, b"cat rests", "cat.txt")
    target = storage.save_file(tmp_path, b"dog rests", "dog.txt")
    for metadata, text in [(source, b"cat rests"), (target, b"dog rests")]:
        ingest.index_document(tmp_path, metadata, text, FixtureEmbedder())
    source_ref = search.document_evidence(tmp_path, source["document_id"], "v1")[0]["evidence_id"]
    target_ref = search.document_evidence(tmp_path, target["document_id"], "v1")[0]["evidence_id"]
    link = {
        "document_id": target["document_id"],
        "version": "v1",
        "source_version": "v1",
        "relation": "related",
        "source_chunk_id": source_ref,
        "target_chunk_id": target_ref,
    }
    search.save_organization(
        tmp_path,
        source["document_id"],
        "v1",
        {"status": "evaluated", "folder": "Project", "links": [link], "groups": []},
    )
    entered, release = threading.Event(), threading.Event()
    _blocked_pointer(monkeypatch, entered, release)
    with ThreadPoolExecutor(max_workers=1) as pool:
        request = pool.submit(server.search, "cat", mode="keyword", evaluate=True, detail="full")
        assert entered.wait(3)
        try:
            if mutation == "link_reset":
                search.save_organization(
                    tmp_path,
                    source["document_id"],
                    "v1",
                    {"status": "evaluated", "folder": "Project", "links": [], "groups": []},
                )
            elif mutation == "link_target_update":
                storage.save_file(
                    tmp_path, b"new dog head", "dog.txt", document_id=target["document_id"]
                )
            else:
                storage.delete_document(tmp_path, target["document_id"], "v1")
        finally:
            release.set()
        result = request.result(timeout=5)
    assert result["matches"][0]["links"] == []
    assert storage.read_file(tmp_path, source["document_id"], "v1")[0] == b"cat rests"
