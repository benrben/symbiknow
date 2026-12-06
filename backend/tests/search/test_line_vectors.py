"""Line vectors: a passage ranks by cos(question, passage) + cos(question, its best line) (search/lines.py)."""

import re

import numpy as np
import pyarrow as pa
import pytest

from symbiknow.ingestion.service import index_document
from symbiknow.library import storage
from symbiknow.library.evidence import receipt
from symbiknow.search import index as search
from symbiknow.search import lines
from tests.search.test_search import FixtureTokenizer

# One line about cats among four about dogs: as a whole the passage is mostly about dogs.
ONE_CAT_LINE = (b"# Pets\n\nThe cat sleeps on the warm mat. The dog runs in the big park. The dog barks at the mail "
                b"van. The dog digs a hole in the yard. The dog chews an old red shoe.")
# Every line mentions cats a little: the passage as a whole is closer to "cats", no line is clearly about them.
EVERY_LINE_A_LITTLE = (b"# Play\n\nA cat and a dog and another dog play. A cat chases a dog and a dog again. "
                       b"One cat watches a dog and one more dog.")


class CountEmbedder:
    """Test-only vectors: [cat words, dog words, 0.1]. "feline" counts as a cat word, so a "feline" query has no
    word match and hybrid search ranks by meaning alone."""

    model_id = "test-line-vectors"
    chunk_tokenizer = FixtureTokenizer()

    def __init__(self):
        self.calls = []

    def embed_documents(self, texts, title="none"):
        self.calls.append(list(texts))
        return [self.embed_query(text) for text in texts]

    def embed_query(self, text):
        words = re.findall(r"[a-z]+", text.lower())
        return [float(sum(w in ("cat", "feline") for w in words)), float(words.count("dog")), 0.1]


@pytest.fixture
def library(tmp_path):
    storage.init_storage(tmp_path)
    embedder = CountEmbedder()
    one = storage.save_file(tmp_path, ONE_CAT_LINE, "one-cat-line.md")
    little = storage.save_file(tmp_path, EVERY_LINE_A_LITTLE, "every-line-a-little.md")
    for meta, content in ((one, ONE_CAT_LINE), (little, EVERY_LINE_A_LITTLE)):
        assert index_document(tmp_path, meta, content, embedder)["status"] == "indexed"
    return tmp_path, embedder, one, little


def _stored(root):
    table = search._table(root, "chunks")
    return {row["document_id"]: row for row in table.search().select(["document_id", "text", "line_vectors"])
            .limit(100).to_list()}


def _first(root, embedder, mode):
    return [m["document_id"] for m in search.find_documents(root, "feline", mode=mode, embedder=embedder)]


def test_index_stores_one_int8_unit_vector_per_line(library):
    root, _, one, _ = library
    row = _stored(root)[one["document_id"]]
    assert len(row["line_vectors"]) == len(lines.lines_of(row["text"])) == 5
    matrix = np.array(row["line_vectors"], dtype=np.float32)
    assert np.allclose(np.linalg.norm(matrix, axis=1), lines.SCALE, atol=1.5)
    assert row["line_vectors"][0][:2] == [126, 0]  # "The cat sleeps on the warm mat.": [1, 0, 0.1] scaled to 127


@pytest.mark.parametrize("mode", ["semantic", "hybrid"])
def test_one_strong_line_lifts_its_passage(library, mode):
    root, embedder, one, little = library
    assert _first(root, embedder, mode) == [one["document_id"], little["document_id"]]


@pytest.mark.parametrize("mode", ["semantic", "hybrid"])
def test_library_from_before_line_vectors_keeps_order_then_fill_adds_them(library, mode):
    root, embedder, one, little = library
    before = {key: receipt(root, key)["evidence_revision"] for key in (one["document_id"], little["document_id"])}
    versions = storage.list_versions(root, one["document_id"])
    search._table(root, "chunks").drop_columns(["line_vectors"])  # a library indexed before line vectors

    assert _first(root, embedder, mode) == [little["document_id"], one["document_id"]]  # passage order, as before

    assert search.fill_line_vectors(root, embedder) == 2
    assert _first(root, embedder, mode) == [one["document_id"], little["document_id"]]
    assert len(_stored(root)[one["document_id"]]["line_vectors"]) == 5
    assert {key: receipt(root, key)["evidence_revision"] for key in before} == before  # same evidence
    assert storage.list_versions(root, one["document_id"]) == versions  # no new version
    assert search.fill_line_vectors(root, embedder) == 0


def test_rows_written_without_line_vectors_store_null_and_get_filled(tmp_path):
    storage.init_storage(tmp_path)
    embedder = CountEmbedder()
    meta = storage.save_file(tmp_path, b"cat", "plain.txt")
    search.put_chunks(tmp_path, meta, [{"chunk_id": meta["document_id"] + ":v1:t0", "text": "The cat sleeps all day.",
                                        "basis": "text", "provenance_json": "{}", "vector": [1.0, 0.0, 0.1]}],
                      embedder.model_id)
    assert _stored(tmp_path)[meta["document_id"]]["line_vectors"] is None
    assert search.fill_line_vectors(tmp_path, embedder) == 1
    assert len(_stored(tmp_path)[meta["document_id"]]["line_vectors"]) == 1


def test_a_passage_without_lines_stores_an_empty_list_and_is_not_filled_again(tmp_path):
    storage.init_storage(tmp_path)
    embedder = CountEmbedder()
    content = b"cat dog"  # no line of four words or more
    meta = storage.save_file(tmp_path, content, "short.txt")
    assert index_document(tmp_path, meta, content, embedder)["status"] == "indexed"
    assert _stored(tmp_path)[meta["document_id"]]["line_vectors"] == []
    assert search.fill_line_vectors(tmp_path, embedder) == 0


def test_fill_skips_a_passage_that_changed_while_eyes_ran(library):
    root, embedder, one, _ = library
    search._table(root, "chunks").drop_columns(["line_vectors"])
    new = b"# Pets\n\nThe cat now sleeps on the sofa all day long."

    class ChangingEmbedder(CountEmbedder):
        def embed_documents(self, texts, title="none"):
            if title == "one-cat-line.md" and not self.calls:
                # A new version arrives between reading the passages and writing their line vectors.
                self.calls.append(["new version"])
                meta = storage.save_file(root, new, "one-cat-line.md", document_id=one["document_id"])
                assert index_document(root, meta, new, CountEmbedder())["status"] == "indexed"
            return super().embed_documents(texts, title)

    filled = search.fill_line_vectors(root, ChangingEmbedder())
    row = _stored(root)[one["document_id"]]
    assert "sofa" in row["text"] and len(row["line_vectors"]) == 1  # the new version's own line vectors
    assert filled == 1  # only the other document's passage was written


def test_best_line_uses_the_fallback_for_rows_without_lines():
    column = pa.array([None, [], [[127, 0, 0], [0, 127, 0]]], type=lines.column_type(3))
    best = lines.best_line(column, [0.0, 2.0, 0.0], fallback=[0.1, 0.2, 0.3])
    assert np.allclose(best, [0.1, 0.2, 1.0])


def test_each_passage_of_a_long_file_gets_its_own_line_vectors(tmp_path):
    """Lines go to Eyes 32 passages at a time while passages go 4 at a time; the two must stay aligned."""

    class LengthEmbedder(CountEmbedder):
        def embed_query(self, text):
            return [float(len(text.split())), 1.0, 0.0]

    storage.init_storage(tmp_path)
    embedder = LengthEmbedder()
    content = "".join(f"# Part {i}\n\nThis part says {'more ' * i}words.\n\n" for i in range(70)).encode()
    meta = storage.save_file(tmp_path, content, "long.md")
    assert index_document(tmp_path, meta, content, embedder)["status"] == "indexed"
    rows = search._table(tmp_path, "chunks").search().select(["text", "line_vectors"]).limit(200).to_list()
    assert len(rows) > 2 * 32
    for row in rows:
        expected = lines.quantize(embedder.embed_documents(lines.lines_of(row["text"]))).tolist()
        assert row["line_vectors"] == expected, row["text"]
