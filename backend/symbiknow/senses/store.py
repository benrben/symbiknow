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
CREATE TABLE IF NOT EXISTS notes (
 id TEXT PRIMARY KEY, document_id TEXT NOT NULL, status TEXT NOT NULL, author TEXT NOT NULL,
 payload TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS notes_document ON notes(document_id, status);
CREATE INDEX IF NOT EXISTS notes_status ON notes(status, updated);
"""


def _path(data_dir):
    return Path(data_dir) / "senses" / "changes.sqlite3"


def _write(data_dir):
    path = _path(data_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=15)
    db.executescript(SCHEMA)
    return db


_UPGRADED = set()  # databases whose schema this process has brought up to date


def _read(data_dir):
    path = _path(data_dir)
    if not path.exists():
        return None
    if path not in _UPGRADED:
        # A database from an older release lacks newer tables (notes): create them once before reading.
        with closing(_write(data_dir)):
            pass
        _UPGRADED.add(path)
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


def current_lines(data_dir):
    """{document_id: (version, filename, lines)} for the newest stored version of each document."""
    db = _read(data_dir)
    if db is None:
        return {}
    with closing(db):
        rows = db.execute("SELECT document_id, version, filename, lines FROM lines").fetchall()
    newest = {}
    for document_id, version, filename, lines in rows:
        number = int(str(version).lstrip("v") or 0)
        if document_id not in newest or number > newest[document_id][0]:
            newest[document_id] = (number, version, filename, lines)
    return {d: (v, f, json.loads(lines)) for d, (_, v, f, lines) in newest.items()}


def lines_for(data_dir, document_id, version):
    db = _read(data_dir)
    if db is None:
        return None
    with closing(db):
        row = db.execute("SELECT lines FROM lines WHERE document_id=? AND version=?",
                         (document_id, str(version))).fetchone()
    return json.loads(row[0]) if row else None


def save_note(data_dir, note):
    """Insert a note; the same note again only adds a supporter. Returns 1 when it is new."""
    now = time.time_ns()
    with closing(_write(data_dir)) as db, db:
        row = db.execute("SELECT payload FROM notes WHERE id=?", (note["id"],)).fetchone()
        if row:
            current = json.loads(row[0])
            current["supporters"] = current.get("supporters", 1) + 1
            db.execute("UPDATE notes SET payload=?, updated=? WHERE id=?", (json.dumps(current), now, note["id"]))
            return 0
        payload = dict(note, supporters=1, created_at=now)
        db.execute("INSERT INTO notes VALUES(?,?,?,?,?,?,?)",
                   (note["id"], note["document_id"], note["status"], note["author"], json.dumps(payload), now, now))
        return 1


def note(data_dir, note_id):
    db = _read(data_dir)
    if db is None:
        return None
    with closing(db):
        row = db.execute("SELECT payload FROM notes WHERE id=?", (note_id,)).fetchone()
    return json.loads(row[0]) if row else None


def notes(data_dir, document_id=None, status=None, limit=500):
    db = _read(data_dir)
    if db is None:
        return []
    where, args = [], []
    if document_id is not None:
        where.append("document_id=?")
        args.append(document_id)
    if status is not None:
        where.append("status=?")
        args.append(status)
    sql = "SELECT payload FROM notes" + (" WHERE " + " AND ".join(where) if where else "") + \
        " ORDER BY updated DESC LIMIT ?"
    with closing(db):
        rows = db.execute(sql, (*args, int(limit))).fetchall()
    return [json.loads(r[0]) for r in rows]


def update_note(data_dir, note_id, **fields):
    now = time.time_ns()
    with closing(_write(data_dir)) as db, db:
        row = db.execute("SELECT payload FROM notes WHERE id=?", (note_id,)).fetchone()
        if not row:
            return None
        payload = dict(json.loads(row[0]), **fields, updated_at=now)
        db.execute("UPDATE notes SET payload=?, status=?, updated=? WHERE id=?",
                   (json.dumps(payload), payload["status"], now, note_id))
        return payload


def changes_since(data_dir, since_ns, limit=200):
    """[(document_id, version, payload)] of change lists recorded at or after since_ns (newest first)."""
    db = _read(data_dir)
    if db is None:
        return []
    with closing(db):
        rows = db.execute("SELECT document_id, version, payload FROM changes WHERE recorded>=? "
                          "ORDER BY recorded DESC LIMIT ?", (int(since_ns), int(limit))).fetchall()
    return [(d, v, json.loads(p)) for d, v, p in rows]
