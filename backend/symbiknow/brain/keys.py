"""Brain API keys: one key per Factory, stored only as a SHA-256 hash in <data>/brain/keys.sqlite3.

A key record: name (unique), read_folders, write_folders, can_delete (default false), created_at, revoked_at.
The secret is returned once at creation and never stored. Lookup is by hash and every request reads the database,
so a revoked key is refused immediately. SQLite (WAL, one short connection per call) keeps concurrent requests safe.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import threading
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

RESERVED_NAMES = frozenset({"admin", "system"})
NAME_PATTERN = re.compile(r"[A-Za-z0-9][A-Za-z0-9._ -]{0,63}")
SECRET_PREFIX = "sbk_"

SCHEMA = """
CREATE TABLE IF NOT EXISTS keys(
 name TEXT PRIMARY KEY, hash TEXT NOT NULL UNIQUE, read_folders TEXT NOT NULL, write_folders TEXT NOT NULL,
 can_delete INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, revoked_at TEXT);
"""
_SCHEMA_LOCK = threading.Lock()
_READY: set[str] = set()


class InvalidKeyRequest(ValueError):
    """A key request the caller can fix (bad name, bad folder list)."""


class DuplicateKey(InvalidKeyRequest):
    pass


class UnknownKey(LookupError):
    pass


def _path(data_dir) -> Path:
    return Path(data_dir).resolve() / "brain" / "keys.sqlite3"


def _connect(data_dir) -> sqlite3.Connection:
    path = _path(data_dir)
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    if str(path) not in _READY:
        with _SCHEMA_LOCK:
            db.execute("PRAGMA journal_mode=WAL")
            db.executescript(SCHEMA)
            _READY.add(str(path))
    return db


def _open(data_dir) -> sqlite3.Connection:
    path = _path(data_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        _READY.discard(str(path))
    return _connect(data_dir)


def digest(secret: str) -> str:
    return hashlib.sha256(secret.encode("utf-8")).hexdigest()


def clean_folders(value, field: str) -> list[str]:
    """Normalized, deduplicated scope folders. Unfiled ("") can never be granted; it is admin-only."""
    from symbiknow.organization.edits import normalize

    if value is None:
        return []
    if not isinstance(value, list) or len(value) > 200:
        raise InvalidKeyRequest(f"{field} must be a list of folder paths (at most 200)")
    folders = []
    for item in value:
        if not isinstance(item, str) or not item.strip():
            raise InvalidKeyRequest(f"{field} must contain nonempty folder paths such as 'Factories / Acme'")
        try:
            folder = normalize(item)
        except ValueError as error:
            raise InvalidKeyRequest(f"{field}: {error}") from None
        if folder not in folders:
            folders.append(folder)
    return folders


def _record(row, *, with_hash=False) -> dict:
    record = {
        "name": row["name"],
        "read_folders": json.loads(row["read_folders"]),
        "write_folders": json.loads(row["write_folders"]),
        "can_delete": bool(row["can_delete"]),
        "created_at": row["created_at"],
        "revoked_at": row["revoked_at"],
    }
    if with_hash:
        record["hash"] = row["hash"]
    return record


def create(data_dir, name, read_folders=None, write_folders=None, can_delete=False) -> dict:
    """Make a key; the returned dict holds the secret under "key", shown this once."""
    if not isinstance(name, str) or not NAME_PATTERN.fullmatch(name) or name.lower() in RESERVED_NAMES:
        raise InvalidKeyRequest("name must be 1-64 letters, digits, spaces, dots, dashes or underscores (not 'admin')")
    if not isinstance(can_delete, bool):
        raise InvalidKeyRequest("can_delete must be true or false")
    reads = clean_folders(read_folders, "read_folders")
    writes = clean_folders(write_folders, "write_folders")
    secret = SECRET_PREFIX + secrets.token_urlsafe(32)
    created = datetime.now(timezone.utc).isoformat()
    with closing(_open(data_dir)) as db:
        try:
            with db:
                db.execute("INSERT INTO keys(name,hash,read_folders,write_folders,can_delete,created_at) VALUES(?,?,?,?,?,?)",
                           (name, digest(secret), json.dumps(reads), json.dumps(writes), int(can_delete), created))
        except sqlite3.IntegrityError:
            raise DuplicateKey(f"A key named {name!r} already exists (revoked names stay reserved)") from None
    return {"name": name, "key": secret, "read_folders": reads, "write_folders": writes,
            "can_delete": can_delete, "created_at": created}


def listing(data_dir) -> list[dict]:
    """Every key, newest first, never with a secret or hash."""
    if not _path(data_dir).exists():
        return []
    with closing(_open(data_dir)) as db:
        return [_record(row) for row in db.execute("SELECT * FROM keys ORDER BY created_at DESC, name")]


def revoke(data_dir, name) -> dict:
    with closing(_open(data_dir)) as db:
        with db:
            row = db.execute("SELECT * FROM keys WHERE name=?", (name,)).fetchone()
            if row is None:
                raise UnknownKey(f"No key named {name!r}")
            if row["revoked_at"] is None:
                db.execute("UPDATE keys SET revoked_at=? WHERE name=?",
                           (datetime.now(timezone.utc).isoformat(), name))
        return _record(db.execute("SELECT * FROM keys WHERE name=?", (name,)).fetchone())


def get(data_dir, name) -> dict | None:
    """The record of a key by name (revoked ones too), without its hash."""
    if not _path(data_dir).exists():
        return None
    with closing(_open(data_dir)) as db:
        row = db.execute("SELECT * FROM keys WHERE name=?", (name,)).fetchone()
    return _record(row) if row else None


def authenticate(data_dir, secret: str) -> dict | None:
    """The active key record for a bearer secret, or None (unknown, malformed or revoked)."""
    if not isinstance(secret, str) or not secret or len(secret) > 512 or not _path(data_dir).exists():
        return None
    wanted = digest(secret)
    with closing(_open(data_dir)) as db:
        row = db.execute("SELECT * FROM keys WHERE hash=?", (wanted,)).fetchone()
    if row is None or not hmac.compare_digest(row["hash"], wanted) or row["revoked_at"] is not None:
        return None
    return _record(row)
