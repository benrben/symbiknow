"""Line vectors: one small Eyes vector per line of a passage, so one strong line can lift its passage.

Search ranks a passage by cos(question, passage) + cos(question, its best line), the idea of OmniEVIE-4B
(Tencent, arXiv 2611.32203) of several vectors per record. Measured 2026-12-06 with the shipped Eyes on 152 real
questions over 1,770 passages, no training: right passage first 99 -> 112, in the top 5 130 -> 139. Re-ranking
only the passages the passage vector finds (top 80) keeps the gain, and int8 storage (7.8 KB per passage against
31 KB as float32) gives the same first places.

A passage without line vectors uses its own score as its best line, which keeps today's order among such passages:
none of its lines is long enough (stored as an empty list), or it was written before line vectors (stored as null,
filled in once by search.index.fill_line_vectors).
"""

import re

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
from lancedb.rerankers import Reranker

SCALE = 127  # unit vectors stored as int8: round(x * 127)
MAX_LINES = 64  # per passage; a 512-token passage has about 10 (1,770 passages, 17,919 lines)
_LINE_BREAK = re.compile(r"(?<=[.;])\s+(?=[A-Z0-9*`(-])")


def lines_of(text):
    """The lines and sentences of a passage that are long enough to answer alone (four words or more)."""
    out = []
    for raw in text.split("\n"):
        for piece in _LINE_BREAK.split(raw):
            piece = piece.strip(" -*")
            if len(piece.split()) >= 4:
                out.append(piece)
    return out


def column_type(dimension):
    return pa.list_(pa.list_(pa.int8(), dimension))


def quantize(vectors):
    vectors = np.asarray(vectors, dtype=np.float32)
    vectors = vectors / np.clip(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-12, None)
    return np.clip(np.rint(vectors * SCALE), -SCALE, SCALE).astype(np.int8)


def embed(embedder, texts, title):
    """[the int8 vectors of each text's lines] for texts of one document, in one Eyes call."""
    per_text = [lines_of(text)[:MAX_LINES] for text in texts]
    flat = [line for lines in per_text for line in lines]
    if not flat:
        return [[] for _ in texts]
    vectors = quantize(embedder.embed_documents(flat, title))
    out, start = [], 0
    for lines in per_text:
        out.append(vectors[start:start + len(lines)].tolist())
        start += len(lines)
    return out


def _unit(vector):
    vector = np.asarray(vector, dtype=np.float32).reshape(-1)
    return vector / max(float(np.linalg.norm(vector)), 1e-12)


def best_line(column, query, fallback):
    """Per row, the best cosine between the query and the row's lines; fallback[row] for a row without lines."""
    best = np.array(fallback, dtype=np.float32)
    if len(best) == 0:
        return best
    column = column.combine_chunks() if isinstance(column, pa.ChunkedArray) else column
    lengths = pc.fill_null(pc.list_value_length(column), 0).to_numpy(zero_copy_only=False)
    lines = column.flatten()  # skips null rows, so it lines up with the lengths above
    if len(lines) == 0:
        return best
    matrix = lines.flatten().to_numpy(zero_copy_only=False).reshape(len(lines), -1).astype(np.float32)
    scores = matrix @ _unit(query) / SCALE
    has = lengths > 0
    starts = np.concatenate([[0], np.cumsum(lengths)[:-1]])[has]
    best[has] = np.maximum.reduceat(scores, starts)
    return best


def passage_cosines(column, query):
    """Cosine between the query and each row's stored passage vector."""
    column = column.combine_chunks() if isinstance(column, pa.ChunkedArray) else column
    if len(column) == 0:
        return np.zeros(0, dtype=np.float32)
    matrix = column.flatten().to_numpy(zero_copy_only=False).reshape(len(column), -1).astype(np.float32)
    norms = np.clip(np.linalg.norm(matrix, axis=1), 1e-12, None)
    return matrix @ _unit(query) / norms


class LineReranker(Reranker):
    """Hybrid search: re-order the meaning side by passage + best line before it is fused with the word side.

    LanceDB hands rerankers distances already scaled to 0..1 (0 best) and restores the stored ones afterwards, so the
    passage score is computed again here from the passage vector."""

    def __init__(self, inner, query_vector):
        super().__init__(return_score="relevance")
        self.inner, self.query_vector = inner, query_vector

    def rerank_hybrid(self, query, vector_results, fts_results):
        extra = ("vector", "line_vectors")
        if vector_results.num_rows and "line_vectors" in vector_results.column_names:
            cosine = passage_cosines(vector_results.column("vector"), self.query_vector)
            score = cosine + best_line(vector_results.column("line_vectors"), self.query_vector, cosine)
            order = np.argsort(-score, kind="stable")
            vector_results, score = vector_results.take(pa.array(order)), score[order]
            spread = float(score.max() - score.min())
            scaled = (score.max() - score) / spread if spread > 0 else np.zeros_like(score)
            index = vector_results.column_names.index("_distance")
            vector_results = vector_results.set_column(index, "_distance", pa.array(scaled, type=pa.float32()))
        vector_results = vector_results.drop_columns([c for c in extra if c in vector_results.column_names])
        fts_results = fts_results.drop_columns([c for c in extra if c in fts_results.column_names])
        return self.inner.rerank_hybrid(query, vector_results, fts_results)
