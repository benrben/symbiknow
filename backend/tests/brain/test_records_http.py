"""The records admin API over real HTTP: admin only, errors are plain, and the model-not-ready answer says retry."""
import httpx2
import pytest

from symbiknow.embeddings import runtime
from symbiknow.embeddings.runtime import EmbeddingUnavailable
from tests.search.test_records import DOG, PR, SECRET, VIDEO, MeaningEmbedder

from .conftest import ADMIN_TOKEN
from .test_http import create_key, session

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
    assert indexed.status_code == 200 and indexed.json() == {"collection": "products", "indexed": 3, "unchanged": 0, "refused": []}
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


def test_a_secret_record_is_refused_alone_over_http(served, embedder):
    reply = post(served.url, "index-records", {"collection": "products", "records": [SECRET, DOG]})
    body = reply.json()
    assert reply.status_code == 200 and body["indexed"] == 1 and [r["id"] for r in body["refused"]] == [SECRET["id"]]


def test_a_repeated_id_is_a_400_that_names_it(served, embedder):
    reply = post(served.url, "index-records", {"collection": "products", "records": [DOG, DOG]})
    assert reply.status_code == 400 and DOG["id"] in reply.json()["error"]


def test_forget_collection_over_http(served, embedder):
    post(served.url, "index-records", {"collection": "products", "records": [DOG, VIDEO]})
    assert post(served.url, "forget-collection", {"collection": "products"}).json() == {"collection": "products", "removed": 2}
    assert post(served.url, "search-records", {"collection": "products", "query": "dog"}).json()["matches"] == []
    assert post(served.url, "forget-collection", {"collection": "../x"}).status_code == 400


ROUTES = {
    "index-records": {"collection": "products", "records": [DOG]},
    "search-records": {"collection": "products", "query": "dog"},
    "forget-records": {"collection": "products", "ids": [DOG["id"]]},
    "forget-collection": {"collection": "products"},
}


@pytest.mark.parametrize("action", sorted(ROUTES))
def test_a_restricted_key_gets_403_on_every_records_route(served, embedder, action):
    key = create_key(served.url, name="factory", read_folders=["Shared"], write_folders=["Factories / A"])["key"]
    reply = post(served.url, action, ROUTES[action], headers={"Authorization": "Bearer " + key})
    assert reply.status_code == 403 and "admin" in reply.json()["error"]


def test_agents_see_no_records_tool(served):
    import asyncio

    key = create_key(served.url, name="factory2", read_folders=["Shared"], write_folders=["Factories / A"])["key"]

    async def names():
        async with session(served.url, key) as client:
            return {tool.name for tool in (await client.list_tools()).tools}

    tools = asyncio.run(names())
    assert "upload_folder" in tools and not any("record" in name for name in tools)
