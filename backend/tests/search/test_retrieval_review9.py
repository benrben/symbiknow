"""Continuation compares refreshed contents with the retained immutable window."""

import json

import pytest

from symbiknow.search import index as search
from symbiknow.api import mcp as server
from symbiknow.library import storage
from tests.api.test_mcp_review9 import populate, result_fixture

pytestmark = pytest.mark.usefixtures("small_pages")


def test_continuation_detects_in_place_refresh_changes(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "search_full", lambda *args: result_fixture(100, 3))
    first = server.search("Q", limit=100)

    def refresh(matches, *args):
        # Final validation deliberately updates entries in place. Comparing this
        # list with its own mutated input would silently accept the new window.
        matches[0]["evidence"][0]["text"] = "changed evaluated passage"
        return matches, search.revisions(tmp_path)

    monkeypatch.setattr(server.application().search, "refresh", refresh)
    with pytest.raises(ValueError, match="changed heads/evidence/links; restart search"):
        server.search("Q", limit=100, continuation=first["page"]["continuation"])


@pytest.mark.parametrize("mutation", ["evidence", "target_update", "target_delete"])
def test_real_continuation_detects_changes_without_derived_revision(
    tmp_path, monkeypatch, mutation
):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    docs = populate(tmp_path, 62)
    source = docs[0]
    target = storage.save_file(tmp_path, b"dog relationship target", "dog.txt")
    ref = f"{target['document_id']}:v1:t0"
    search.put_chunks(
        tmp_path,
        target,
        [
            dict(
                chunk_id=ref,
                text="dog relationship target",
                basis="text",
                vector=[1.0, 0.0, 0.1],
                provenance_json="{}",
            )
        ],
        "review9-test",
    )
    search.set_document_status(
        tmp_path, target, status="indexed", indexed_version="v1", chunk_count=1
    )
    search.save_organization(
        tmp_path,
        source["document_id"],
        "v1",
        dict(
            status="evaluated",
            folder="Project",
            groups=["Group"],
            links=[
                dict(
                    document_id=target["document_id"],
                    version="v1",
                    source_version="v1",
                    source_chunk_id=f"{source['document_id']}:v1:t0",
                    target_chunk_id=ref,
                    relation="related",
                )
            ],
        ),
    )
    args = dict(query="cat", mode="keyword", limit=100, folder="Project")
    full = server.search(**args, detail="full")
    assert next(m for m in full["matches"] if m["document_id"] == source["document_id"])["links"]
    first = server.search(**args)
    assert first["page"]["has_more"]
    revision = search.revisions(tmp_path)
    if mutation == "evidence":
        # Completed same-head extraction publishes a new evidence epoch and
        # index revision; the retained continuation must reject that boundary.
        search.put_chunks(
            tmp_path,
            source,
            [
                dict(
                    chunk_id=f"{source['document_id']}:v1:t0",
                    text="cat changed extracted evidence",
                    basis="text",
                    vector=[1.0, 0.0, 0.1],
                    provenance_json="{}",
                )
            ],
            "review9-test",
        )
    elif mutation == "target_update":
        storage.save_file(tmp_path, b"new dog head", "dog.txt", document_id=target["document_id"])
    else:
        storage.delete_document(tmp_path, target["document_id"], "v1")
    if mutation == "evidence":
        assert search.revisions(tmp_path)["index"] != revision["index"]
    else:
        # Unsupported direct original mutations still require exact final checks.
        assert search.revisions(tmp_path) == revision
    error = "index/organization changes" if mutation == "evidence" else "changed heads/evidence/links"
    with pytest.raises(ValueError, match=error + "; restart search"):
        server.search(**args, continuation=first["page"]["continuation"])
    # Stored cursor remains the original comparison baseline after rejection.
    window = server._CONTINUATIONS[first["page"]["continuation"].split(".")[0]]
    assert window["revision"] == revision
    cached = next(
        m for m in window["result"]["matches"] if m["document_id"] == source["document_id"]
    )
    assert cached["links"]
    assert cached["evidence"][0]["text"] != "cat changed extracted evidence"
    assert json.dumps(window["result"])




def test_cursor_binds_the_answer_cutoff(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "search_full", lambda *args: result_fixture(100, 3))
    args = dict(query="Q", limit=100)
    first = server.search(**args)
    cursor = first["page"]["continuation"]
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", "2.5")
    with pytest.raises(ValueError, match="answer cut-off differ; restart search"):
        server.search(**args, continuation=cursor)
