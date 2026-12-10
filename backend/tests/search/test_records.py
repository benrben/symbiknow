"""Records: short texts kept only to be found again by meaning (FA #167, product records)."""
import re

import numpy as np
import pytest

from symbiknow.search import records

GROUPS = [("dog", "puppy", "canine"), ("image", "picture", "photo"), ("video", "film", "clip"),
          ("pull", "pr", "merge"), ("issue", "ticket", "bug")]


class MeaningEmbedder:
    """Test-only vectors: one slot per group of words that mean the same."""

    def __init__(self, model_id="test-meaning"):
        self.model_id = model_id
        self.documents = []

    def embed_documents(self, texts, title="none"):
        self.documents.extend(texts)
        return [self.embed_query(text) for text in texts]

    def embed_query(self, text):
        words = re.findall(r"[a-z0-9]+", text.lower())
        return [float(sum(w in group for w in words)) for group in GROUPS] + [0.05]


DOG = {"id": "fa-issues:thread-1", "text": "Image of a puppy in the park", "meta": {"factory": "fa-issues"}}
VIDEO = {"id": "launch:thread-2", "text": "Launch film for the product", "meta": {"factory": "launch"}}
PR = {"id": "fa-issues:thread-3", "text": "Pull request that fixes ticket 142", "meta": {"factory": "fa-issues"}}


@pytest.fixture
def embedder():
    return MeaningEmbedder()


@pytest.fixture
def filled(tmp_path, embedder):
    records.upsert(tmp_path, "products", [DOG, VIDEO, PR], embedder=embedder)
    return tmp_path


def ids(result):
    return [m["id"] for m in result["matches"]]


def test_a_question_finds_the_record_that_means_the_same(filled, embedder):
    result = records.search(filled, "products", "the dog picture", embedder=embedder)
    assert ids(result)[0] == DOG["id"]
    assert result["matches"][0]["meta"] == {"factory": "fa-issues"}
    assert result["matches"][0]["score"] > 0.9 > result["matches"][1]["score"]
    assert ids(records.search(filled, "products", "PR for bug 142", embedder=embedder))[0] == PR["id"]
    assert ids(records.search(filled, "products", "a clip", embedder=embedder))[0] == VIDEO["id"]


def test_limit_and_ids_narrow_the_search(filled, embedder):
    assert len(records.search(filled, "products", "picture", limit=2, embedder=embedder)["matches"]) == 2
    only = records.search(filled, "products", "picture", ids=[VIDEO["id"], PR["id"]], embedder=embedder)
    assert DOG["id"] not in ids(only) and only["searched"] == 2
    assert records.search(filled, "products", "picture", ids=[], embedder=embedder)["matches"] == []


def test_collections_are_separate(filled, embedder):
    records.upsert(filled, "notes", [{"id": "n1", "text": "a puppy"}], embedder=embedder)
    assert ids(records.search(filled, "notes", "dog", embedder=embedder)) == ["n1"]
    assert "n1" not in ids(records.search(filled, "products", "dog", embedder=embedder))


def test_same_text_is_not_embedded_again_but_new_meta_is_kept(tmp_path, embedder):
    assert records.upsert(tmp_path, "products", [DOG], embedder=embedder) == {
        "collection": "products", "indexed": 1, "unchanged": 0, "refused": []}
    calls = len(embedder.documents)
    again = records.upsert(tmp_path, "products", [dict(DOG, meta={"factory": "other"})], embedder=embedder)
    assert again["indexed"] == 0 and again["unchanged"] == 1 and len(embedder.documents) == calls
    assert records.search(tmp_path, "products", "dog", embedder=embedder)["matches"][0]["meta"] == {"factory": "other"}
    changed = records.upsert(tmp_path, "products", [dict(DOG, text="A video of a canine")], embedder=embedder)
    assert changed["indexed"] == 1 and records.count(tmp_path, "products") == 1
    assert ids(records.search(tmp_path, "products", "film", embedder=embedder)) == [DOG["id"]]


def test_forget_removes_records(filled, embedder):
    assert records.forget(filled, "products", [DOG["id"], "nope"]) == {"collection": "products", "removed": 1}
    assert DOG["id"] not in ids(records.search(filled, "products", "dog", embedder=embedder))
    assert records.count(filled, "products") == 2


def test_nothing_stored_is_an_empty_answer(tmp_path, embedder):
    assert records.search(tmp_path, "products", "dog", embedder=embedder)["matches"] == []
    assert records.forget(tmp_path, "products", ["x"])["removed"] == 0 and records.count(tmp_path, "products") == 0
    assert not (tmp_path / "records").exists()


def test_a_new_model_embeds_the_records_again_on_the_first_search(filled):
    other = MeaningEmbedder("test-meaning-2")
    result = records.search(filled, "products", "dog", embedder=other)
    assert result["refreshed"] == 3 and ids(result)[0] == DOG["id"]
    assert records.search(filled, "products", "dog", embedder=other)["refreshed"] == 0


@pytest.mark.parametrize("bad", [
    {"id": "", "text": "x"}, {"id": "a", "text": "  "}, {"id": "a"}, {"id": "a", "text": "x" * 4001},
    {"id": "a", "text": "x", "meta": {"k": "v" * 3000}}, {"id": "a", "text": "x", "meta": [1]}, "text",
])
def test_bad_records_are_refused(tmp_path, embedder, bad):
    with pytest.raises(ValueError):
        records.upsert(tmp_path, "products", [bad], embedder=embedder)
    assert not (tmp_path / "records").exists() or records.count(tmp_path, "products") == 0


@pytest.mark.parametrize("call", [
    lambda d, e: records.upsert(d, "../x", [DOG], embedder=e),
    lambda d, e: records.upsert(d, "products", [], embedder=e),
    lambda d, e: records.upsert(d, "products", [DOG] * 101, embedder=e),
    lambda d, e: records.search(d, "products", " ", embedder=e),
    lambda d, e: records.search(d, "products", "x", limit=0, embedder=e),
    lambda d, e: records.search(d, "products", "x", limit=51, embedder=e),
    lambda d, e: records.search(d, "products", "x", ids="a", embedder=e),
    lambda d, e: records.forget(d, "products", []),
])
def test_bad_calls_are_refused(tmp_path, embedder, call):
    with pytest.raises(ValueError):
        call(tmp_path, embedder)


def test_scores_are_cosine_similarity(tmp_path, embedder):
    records.upsert(tmp_path, "products", [{"id": "a", "text": "dog image"}], embedder=embedder)
    score = records.search(tmp_path, "products", "dog", embedder=embedder)["matches"][0]["score"]
    expected = float(np.dot(*(v / np.linalg.norm(v) for v in (np.array(embedder.embed_query("dog image")),
                                                                np.array(embedder.embed_query("dog"))))))
    assert score == pytest.approx(expected, abs=1e-4)


SECRET = {"id": "launch:leaky", "text": "Deploy note with key sk-" + "a1" * 20}


def test_one_secret_does_not_block_the_batch(tmp_path, embedder):
    result = records.upsert(tmp_path, "products", [SECRET, DOG], embedder=embedder)
    assert result["indexed"] == 1 and [r["id"] for r in result["refused"]] == [SECRET["id"]]
    assert "API key" in result["refused"][0]["reason"] and "a1a1" not in result["refused"][0]["reason"]
    assert ids(records.search(tmp_path, "products", "dog", embedder=embedder)) == [DOG["id"]]
    assert not any("sk-" in text for text in embedder.documents)


def test_a_batch_of_only_secrets_stores_nothing_and_loads_no_model(tmp_path):
    class Never:
        model_id = "never"

        def embed_documents(self, texts, title="none"):
            raise AssertionError("no record is left to embed")

    result = records.upsert(tmp_path, "products", [SECRET], embedder=Never())
    assert result["indexed"] == 0 and len(result["refused"]) == 1 and records.count(tmp_path, "products") == 0


def test_a_secret_in_meta_is_refused_too(tmp_path, embedder):
    leaky = {"id": "m", "text": "fine words", "meta": {"token": "ghp_" + "A1" * 20}}
    assert records.upsert(tmp_path, "products", [leaky, DOG], embedder=embedder)["refused"][0]["id"] == "m"


def test_the_same_id_twice_in_one_request_is_refused_by_name(tmp_path, embedder):
    with pytest.raises(ValueError, match="'fa-issues:thread-1' appears twice"):
        records.upsert(tmp_path, "products", [DOG, VIDEO, dict(DOG, text="other")], embedder=embedder)
    with pytest.raises(ValueError, match="launch:leaky"):
        records.upsert(tmp_path, "products", [SECRET, SECRET], embedder=embedder)
    assert records.count(tmp_path, "products") == 0


def test_forget_collection_drops_only_that_collection(filled, embedder):
    records.upsert(filled, "products/other-org", [DOG], embedder=embedder)
    assert records.forget_collection(filled, "products") == {"collection": "products", "removed": 3}
    assert records.count(filled, "products") == 0 and records.count(filled, "products/other-org") == 1
    assert records.forget_collection(filled, "products")["removed"] == 0
