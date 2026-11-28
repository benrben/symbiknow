"""Searches retry a few times when files are saved mid-search, then fail loudly (never a mixed snapshot)."""
import pytest

from symbiknow.api import mcp as server
from symbiknow.ingestion.service import index_document
from symbiknow.library import storage
from symbiknow.search import index as search
from symbiknow.search import service
from tests.search.test_search import FixtureEmbedder


@pytest.fixture
def library(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(search, "get_embedder", lambda: FixtureEmbedder())
    monkeypatch.setattr(service.time, "sleep", lambda seconds: None)
    meta = storage.save_file(tmp_path, b"# Run\nThe backend cat listens on port 8765.", "readme.md")
    index_document(tmp_path, meta, b"# Run\nThe backend cat listens on port 8765.", FixtureEmbedder())
    evidence = server.application().evidence
    real = evidence.find_documents
    calls = []

    def racing(fails):
        def find(*args, **kwargs):
            calls.append(1)
            if len(calls) <= fails:
                raise search.IndexChangedError("Index changed during retrieval; restart search")
            return real(*args, **kwargs)
        monkeypatch.setattr(evidence, "find_documents", find)
        calls.clear()
        return calls
    return racing


def test_three_changes_mid_search_still_return_results(library):
    calls = library(3)
    result = server.search_full("backend cat", mode="keyword")
    assert len(calls) == 4 and [m["filename"] for m in result["matches"]] == ["readme.md"]


def test_a_library_that_keeps_changing_fails_loudly(library):
    calls = library(4)
    with pytest.raises(Exception, match="library is changing"):
        server.search_full("backend cat", mode="keyword")
    assert len(calls) == service.RETRIEVAL_ATTEMPTS
