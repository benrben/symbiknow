"""Owner of <data>/senses/changes.sqlite3: each indexed version's text lines and its judged change list.

Derived data: deleting the file only loses the change lists of past saves.
"""

from contextlib import closing
import json
import sqlite3
import time
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS lines (
 document_id TEXT NOT NULL, version TEXT NOT NULL, filename TEXT NOT NULL, lines TEXT NOT NULL,
 recorded INTEGER NOT NULL, PRIMARY KEY(document_id, version));
CREATE TABLE IF NOT EXISTS changes (
 document_id TEXT NOT NULL, version TEXT NOT NULL, previous TEXT NOT NULL, payload TEXT NOT NULL,
 recorded INTEGER NOT NULL, PRIMARY KEY(document_id, version));
"""


def _path(data_dir):
    return Path(data_dir) / "senses" / "changes.sqlite3"


def _write(data_dir):
    path = _path(data_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=15)
    db.executescript(SCHEMA)
    return db


def _read(data_dir):
    path = _path(data_dir)
    if not path.exists():
        return None
    return sqlite3.connect(f"file:{path}?mode=ro", uri=True, timeout=15)


def save_lines(data_dir, document_id, version, filename, lines):
    """Store one version's lines; returns every stored (version, lines) of that document."""
    with closing(_write(data_dir)) as db, db:
        db.execute("INSERT OR REPLACE INTO lines VALUES(?,?,?,?,?)",
                   (document_id, version, filename, json.dumps(lines), time.time_ns()))
        rows = db.execute("SELECT version, lines FROM lines WHERE document_id=?", (document_id,)).fetchall()
    return [(v, json.loads(text)) for v, text in rows]


def seed_lines(data_dir, entries):
    """Insert (document_id, version, filename, lines) only where that version has no lines yet. Returns the count."""
    with closing(_write(data_dir)) as db, db:
        before = db.total_changes
        db.executemany("INSERT OR IGNORE INTO lines VALUES(?,?,?,?,?)",
                       [(d, v, f, json.dumps(lines), time.time_ns()) for d, v, f, lines in entries])
        return db.total_changes - before


def known_versions(data_dir):
    """Every (document_id, version) that has stored lines."""
    db = _read(data_dir)
    if db is None:
        return set()
    with closing(db):
        return {(d, v) for d, v in db.execute("SELECT document_id, version FROM lines")}


def save_changes(data_dir, payload):
    with closing(_write(data_dir)) as db, db:
        db.execute("INSERT OR REPLACE INTO changes VALUES(?,?,?,?,?)",
                   (payload["document_id"], payload["version"], payload["previous"], json.dumps(payload),
                    time.time_ns()))


def change_payloads(data_dir, document_id):
    """[(version, payload)] of every recorded change list of one document."""
    db = _read(data_dir)
    if db is None:
        return []
    with closing(db):
        rows = db.execute("SELECT version, payload FROM changes WHERE document_id=?", (document_id,)).fetchall()
    return [(v, json.loads(p)) for v, p in rows]
