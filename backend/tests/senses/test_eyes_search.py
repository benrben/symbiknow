"""The shipped Eyes model indexes and finds text end to end (real weights on CPU; skipped without git lfs pull)."""
import pytest

from symbiknow.embeddings import runtime
from symbiknow.ingestion.service import index_document
from symbiknow.library import storage
from symbiknow.search import index as search
from symbiknow.senses import runtime as senses_runtime


def _shipped():
    senses_runtime._check.cache_clear()
    return senses_runtime._check(str(senses_runtime.root()), "eyes") is None


@pytest.mark.skipif(not _shipped(), reason="shipped Eyes weights not present (git lfs pull)")
def test_real_eyes_indexes_and_finds_by_meaning(tmp_path, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    runtime._tokenizer.cache_clear()
    embedder = runtime.ModelManager(timeout=0)
    docs = {
        "deploy.md": b"# Deploying\n\nThe backend listens on port 8765 and the browser connects to it locally.",
        "baking.md": b"# Bread\n\nKnead the dough for ten minutes, then let it rise for an hour.",
    }
    ids = {}
    for name, content in docs.items():
        meta = storage.save_file(tmp_path, content, name)
        state = index_document(tmp_path, meta, content, embedder)
        assert state["status"] == "indexed"
        ids[name] = meta["document_id"]
    assert runtime.validate_index(tmp_path) is True
    assert search.stale_documents(tmp_path, runtime.model_id()) == []
    found = search.find_documents(tmp_path, "which network address does the server use", "semantic", 2,
                                  embedder=embedder)
    assert found[0]["document_id"] == ids["deploy.md"]
    assert embedder.stats()["model"] == runtime.model_id()
