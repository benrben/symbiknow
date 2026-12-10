"""Records: short texts a program keeps in the Brain only to find them again by meaning.

Factory Anything keeps one product record per Job (what the Job made, in the words of its request). A record is not a
note: it has no file, no folder and no place in the Files list, and dreaming and digests never read it. It is an ID, a
text and a little data the caller wants back, in a named collection (``products``). The text is embedded with the same
Eyes model that searches notes, so "the dog image" finds a record that says "puppy picture".

* :func:`upsert` stores up to 100 records; a record whose text has not changed is not embedded again. A record with a
  secret in it is refused on its own (``refused``): the rest of the batch is stored.
* :func:`search` returns the best IDs for a question, with a score (cosine similarity, -1 to 1). Rank matters more than
  the number: in a check with the real Eyes model on 5 product records the right record came first for 5 of 5
  questions, scoring 0.35 to 0.67, while the wrong ones scored 0.14 to 0.36. Take the top few; do not rely on a cut-off.
* :func:`forget` removes records by ID; :func:`forget_collection` drops a whole collection.

The data is derived: it lives in ``<data>/records/records.sqlite3`` and a caller can rebuild it from its own records.
A record kept with another embedding model is embedded again the first time it is searched, so a model change never
mixes vectors. Reached over the admin API (``/api/index-records``, ``/api/search-records``, ``/api/forget-records``, ``/api/forget-collection``).
"""

from contextlib import closing
import hashlib
import json
import re
import sqlite3
import time
from pathlib import Path

import numpy as np

from symbiknow.library import secret_scan

MAX_RECORDS = 100  # per upsert call
MAX_TEXT = 4000  # characters; Eyes reads about the first 600 words
MAX_META_BYTES = 2000
MAX_ID = 200
MAX_LIMIT = 50
MAX_STALE = 256  # records embedded again in one search after a model change
BATCH = 32
_COLLECTION = re.compile(r"[A-Za-z0-9][A-Za-z0-9 _./:-]{0,119}")
SCHEMA = """
CREATE TABLE IF NOT EXISTS records (
 collection TEXT NOT NULL, id TEXT NOT NULL, text TEXT NOT NULL, text_sha TEXT NOT NULL, meta TEXT NOT NULL,
 model TEXT NOT NULL, dimension INTEGER NOT NULL, vector BLOB NOT NULL, updated REAL NOT NULL,
 PRIMARY KEY(collection, id));
"""


def _path(data_dir):
    return Path(data_dir) / "records" / "records.sqlite3"


def _open(data_dir, *, create):
    path = _path(data_dir)
    if not create and not path.exists():
        return None
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=15)
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript(SCHEMA)
    return db


def _collection(value):
    if not isinstance(value, str) or not _COLLECTION.fullmatch(value):
        raise ValueError("collection is a short name such as products (letters, digits, space and _ . / : -)")
    return value


def _clean(record):
    if not isinstance(record, dict):
        raise ValueError("Each record is an object: {id, text, meta?}")
    identity, text, meta = record.get("id"), record.get("text"), record.get("meta") or {}
    if not isinstance(identity, str) or not identity.strip() or len(identity) > MAX_ID:
        raise ValueError(f"id is required: text of at most {MAX_ID} characters")
    if not isinstance(text, str) or not text.strip():
        raise ValueError(f"text is required for record {identity!r}: what to find it by")
    text = " ".join(text.split())
    if len(text) > MAX_TEXT:
        raise ValueError(f"text of record {identity!r} is over {MAX_TEXT} characters; send the title and the request, not the result")
    if not isinstance(meta, dict) or len(json.dumps(meta).encode()) > MAX_META_BYTES:
        raise ValueError(f"meta of record {identity!r} must be an object of at most {MAX_META_BYTES} bytes")
    return identity, text, meta


def _checked(text, meta):
    """Raises ``SecretFound`` when the record holds a credential in a well-known format (nothing is stored)."""
    secret_scan.check(text.encode(), json.dumps(meta))


def _unit(vectors):
    vectors = np.asarray(vectors, dtype=np.float32)
    return vectors / np.clip(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-12, None)


def _embedder(embedder):
    if embedder is not None:
        return embedder
    from symbiknow.embeddings.runtime import get_embedder

    return get_embedder()


def _embed(embedder, texts):
    out = []
    for start in range(0, len(texts), BATCH):
        out.append(_unit(embedder.embed_documents(texts[start:start + BATCH], "none")))
    return np.concatenate(out) if out else np.zeros((0, 0), dtype=np.float32)


def upsert(data_dir, collection, records, *, embedder=None):
    """Store ``records`` (``[{"id", "text", "meta"?}]``); a record with the same ID replaces the old one.

    Returns ``{"collection", "indexed", "unchanged", "refused"}``: ``unchanged`` records already had this text and
    model; ``refused`` is ``[{"id", "reason"}]`` for records that hold a secret (the others are stored). A record that is
    not well formed, or an ID twice in one call, raises ``ValueError`` before anything is stored."""
    collection = _collection(collection)
    if not isinstance(records, list) or not 1 <= len(records) <= MAX_RECORDS:
        raise ValueError(f"Send between 1 and {MAX_RECORDS} records")
    cleaned, refused = {}, []
    for record in records:
        identity, text, meta = _clean(record)
        if identity in cleaned or any(identity == r["id"] for r in refused):
            raise ValueError(f"id {identity!r} appears twice in one request; send each record once")
        try:
            _checked(text, meta)
        except secret_scan.SecretFound as error:
            refused.append({"id": identity, "reason": str(error)})
        else:
            cleaned[identity] = (text, meta)
    if not cleaned:
        return {"collection": collection, "indexed": 0, "unchanged": 0, "refused": refused}
    embedder = _embedder(embedder)
    model = embedder.model_id
    with closing(_open(data_dir, create=True)) as db:
        placeholders = ",".join("?" * len(cleaned))
        known = {row[0]: row[1:] for row in db.execute(
            f"SELECT id, text_sha, model FROM records WHERE collection=? AND id IN ({placeholders})",
            (collection, *cleaned))}
        sha = {i: hashlib.sha256(t.encode()).hexdigest() for i, (t, _) in cleaned.items()}
        fresh = [i for i in cleaned if known.get(i) != (sha[i], model)]
        vectors = _embed(embedder, [cleaned[i][0] for i in fresh])  # the slow part, outside any transaction
        now = time.time()
        with db:
            for identity, vector in zip(fresh, vectors):
                text, meta = cleaned[identity]
                db.execute("INSERT OR REPLACE INTO records VALUES(?,?,?,?,?,?,?,?,?)",
                           (collection, identity, text, sha[identity], json.dumps(meta, sort_keys=True), model,
                            len(vector), vector.astype(np.float32).tobytes(), now))
            for identity in cleaned.keys() - set(fresh):  # same text: only the data it carries may have changed
                db.execute("UPDATE records SET meta=?, updated=? WHERE collection=? AND id=?",
                           (json.dumps(cleaned[identity][1], sort_keys=True), now, collection, identity))
    return {"collection": collection, "indexed": len(fresh), "unchanged": len(cleaned) - len(fresh),
            "refused": refused}


def forget(data_dir, collection, ids):
    """Remove records by ID (an ID that is not there is ignored). Returns ``{"collection", "removed"}``."""
    collection = _collection(collection)
    if not isinstance(ids, list) or not 1 <= len(ids) <= 500 or not all(isinstance(i, str) for i in ids):
        raise ValueError("ids is a list of 1 to 500 record IDs")
    db = _open(data_dir, create=False)
    if db is None:
        return {"collection": collection, "removed": 0}
    with closing(db), db:
        removed = db.execute(f"DELETE FROM records WHERE collection=? AND id IN ({','.join('?' * len(ids))})",
                             (collection, *ids)).rowcount
    return {"collection": collection, "removed": removed}


def forget_collection(data_dir, collection):
    """Drop every record of ``collection`` (for example an organization that was deleted). ``{"collection", "removed"}``."""
    collection = _collection(collection)
    db = _open(data_dir, create=False)
    if db is None:
        return {"collection": collection, "removed": 0}
    with closing(db), db:
        removed = db.execute("DELETE FROM records WHERE collection=?", (collection,)).rowcount
    return {"collection": collection, "removed": removed}


def count(data_dir, collection):
    """How many records ``collection`` holds."""
    db = _open(data_dir, create=False)
    if db is None:
        return 0
    with closing(db):
        return db.execute("SELECT COUNT(*) FROM records WHERE collection=?", (_collection(collection),)).fetchone()[0]


def _refresh_stale(db, collection, ids, embedder, model):
    """Embed again (bounded) the records kept with another model, so one search never mixes models."""
    where, args = "collection=? AND model != ?", [collection, model]
    if ids is not None:
        where += f" AND id IN ({','.join('?' * len(ids))})"
        args += ids
    stale = db.execute(f"SELECT id, text FROM records WHERE {where} LIMIT {MAX_STALE}", args).fetchall()
    if not stale:
        return 0
    vectors = _embed(embedder, [text for _, text in stale])
    with db:
        for (identity, _), vector in zip(stale, vectors):
            db.execute("UPDATE records SET model=?, dimension=?, vector=? WHERE collection=? AND id=?",
                       (model, len(vector), vector.astype(np.float32).tobytes(), collection, identity))
    return len(stale)


def search(data_dir, collection, query, *, limit=10, ids=None, embedder=None):
    """The records of ``collection`` closest in meaning to ``query``: ``{"matches": [{"id", "score", "meta"}], ...}``.

    ``ids`` limits the search to those records (for example one Factory's). ``score`` is cosine similarity."""
    collection = _collection(collection)
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query is required: what to find, in words")
    if type(limit) is not int or not 1 <= limit <= MAX_LIMIT:
        raise ValueError(f"limit is between 1 and {MAX_LIMIT}")
    if ids is not None and (not isinstance(ids, list) or len(ids) > 5000 or not all(isinstance(i, str) for i in ids)):
        raise ValueError("ids is a list of at most 5000 record IDs")
    empty = {"collection": collection, "matches": [], "searched": 0, "refreshed": 0}
    db = _open(data_dir, create=False)
    if db is None or ids == []:
        return empty
    embedder = _embedder(embedder)
    model = embedder.model_id
    with closing(db):
        refreshed = _refresh_stale(db, collection, ids, embedder, model)
        where, args = "collection=? AND model=?", [collection, model]
        if ids is not None:
            where += f" AND id IN ({','.join('?' * len(ids))})"
            args += ids
        rows = db.execute(f"SELECT id, meta, dimension, vector FROM records WHERE {where}", args).fetchall()
    if not rows:
        return dict(empty, refreshed=refreshed)
    question = _unit(np.asarray(embedder.embed_query(query), dtype=np.float32)[None, :])[0]
    rows = [row for row in rows if row[2] == len(question)]
    if not rows:
        return dict(empty, refreshed=refreshed)
    scores = np.stack([np.frombuffer(row[3], dtype=np.float32) for row in rows]) @ question
    order = np.argsort(-scores, kind="stable")[:limit]
    matches = [{"id": rows[i][0], "score": round(float(scores[i]), 4), "meta": json.loads(rows[i][1])} for i in order]
    return {"collection": collection, "matches": matches, "searched": len(rows), "refreshed": refreshed}
