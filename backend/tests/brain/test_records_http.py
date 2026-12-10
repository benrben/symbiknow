"""The records admin API over real HTTP: admin only, errors are plain, and the model-not-ready answer says retry."""
import httpx2
import pytest

from symbiknow.embeddings import runtime
from symbiknow.embeddings.runtime import EmbeddingUnavailable
from tests.search.test_records import DOG, PR, VIDEO, MeaningEmbedder

from .conftest import ADMIN_TOKEN

ADMIN = {"Authorization": f"Bearer {ADMIN_TOKEN}"}


@pytest.fixture
def embedder(monkeypatch):
    fake = MeaningEmbedder()
    monkeypatch.setattr(runtime, "get_embedder", lambda: fake)
    return fake


def post(url, action, body, headers=ADMIN):
    return httpx2.post(f"{url}/api/{action}", json=body, headers=headers)


def test_index_search_and_forget_over_http(served, embedder):
    url = served.url
    indexed = post(url, "index-records", {"collection": "products", "records": [DOG, VIDEO, PR]})
    assert indexed.status_code == 200 and indexed.json() == {"collection": "products", "indexed": 3, "unchanged": 0}
    found = post(url, "search-records", {"collection": "products", "query": "the dog picture", "limit": 2}).json()
    assert [m["id"] for m in found["matches"]] == [DOG["id"], found["matches"][1]["id"]]
    assert set(found["matches"][0]) == {"id", "score", "meta"}
    narrowed = post(url, "search-records", {"collection": "products", "query": "picture", "ids": [PR["id"]]}).json()
    assert [m["id"] for m in narrowed["matches"]] == [PR["id"]]
    assert post(url, "forget-records", {"collection": "products", "ids": [DOG["id"]]}).json()["removed"] == 1
    assert DOG["id"] not in [m["id"] for m in post(url, "search-records", {"collection": "products", "query": "dog"}).json()["matches"]]


def test_only_the_admin_may_use_it(served, embedder):
    body = {"collection": "products", "query": "dog"}
    assert post(served.url, "search-records", body, headers={}).status_code == 401
    assert post(served.url, "search-records", body, headers={"Authorization": "Bearer nope"}).status_code == 401


def test_bad_calls_get_a_plain_error(served, embedder):
    bad = post(served.url, "index-records", {"collection": "products", "records": [{"id": "a"}]})
    assert bad.status_code == 400 and "text is required" in bad.json()["error"]
    assert post(served.url, "search-records", {"collection": "products", "query": ""}).status_code == 400
    assert post(served.url, "index-records", ["not", "an", "object"]).status_code == 400


def test_a_model_that_is_not_ready_says_to_retry(served, monkeypatch):
    class NotReady:
        model_id = "x"

        def embed_documents(self, texts, title="none"):
            raise EmbeddingUnavailable("The search model is still loading")

    monkeypatch.setattr(runtime, "get_embedder", lambda: NotReady())
    reply = post(served.url, "index-records", {"collection": "products", "records": [DOG]})
    assert reply.status_code == 503 and reply.json() == {"error": "The search model is still loading", "retry": True}
