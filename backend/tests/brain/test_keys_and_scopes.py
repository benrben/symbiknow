"""Scope matching, the actor header, and the key store (hash only, revoke, concurrency)."""

import sqlite3
import threading

import pytest

from symbiknow.brain import access, keys


@pytest.mark.parametrize("roots,folder,expected", [
    (["Factories / A"], "Factories / A", True),
    (["Factories / A"], "Factories / A / x", True),
    (["Factories / A"], "Factories / A / x / y", True),
    (["Factories / A"], "Factories / AB", False),          # whole segments only
    (["Factories / A"], "Factories / AB / x", False),
    (["Factories / A"], "factories / a", False),           # case-sensitive
    (["Factories / A"], "Factories", False),               # a parent is not covered
    (["Factories / A"], "", False),                        # Unfiled is admin-only
    ([], "Factories / A", False),
    (["Shared", "Factories / A"], "Shared / notes", True),
    (["Shared", "Factories / A"], "Factories / B", False),
])
def test_scope_matching(roots, folder, expected):
    assert access.covers(roots, folder) is expected


def test_write_scope_implies_read_scope():
    principal = access.Principal("a", read_folders=("Shared",), write_folders=("Factories / A",))
    assert set(principal.readable) == {"Shared", "Factories / A"}
    assert access.covers(principal.readable, "Factories / A / x") and not access.covers(principal.write_folders, "Shared")


def test_actor_header_parsing():
    assert access.parse_actor("factory=f1; job=j7; agent=writer") == {
        "actor": "factory=f1; job=j7; agent=writer", "factory": "f1", "job": "j7", "agent": "writer", "person": False}
    assert access.parse_actor("person")["person"] is True
    assert access.parse_actor("person")["actor"] == "person"
    assert access.parse_actor(None) == {"actor": None, "factory": None, "job": None, "agent": None, "person": False}
    odd = access.parse_actor("factory=f1;unknown=x;job=")
    assert odd["factory"] == "f1" and odd["job"] is None and odd["agent"] is None
    assert "\n" not in access.parse_actor("agent=a\nb")["actor"]
    written = access.written_by_of(access.Principal("fa", actor="factory=f1; agent=w"))
    assert written == {"key": "fa", "actor": "factory=f1; agent=w", "factory": "f1", "job": None, "agent": "w",
                       "person": False}


def test_key_create_list_revoke_stores_only_a_hash(tmp_path):
    created = keys.create(tmp_path, "acme", ["Shared"], ["Factories / Acme"])
    assert set(created) == {"name", "key", "read_folders", "write_folders", "can_delete", "created_at"}
    assert created["can_delete"] is False
    secret = created["key"]
    # Nothing in the database equals or contains the secret; only its SHA-256 is kept.
    with sqlite3.connect(tmp_path / "brain" / "keys.sqlite3") as db:
        dump = "\n".join(str(row) for row in db.execute("SELECT * FROM keys"))
    assert secret not in dump and keys.digest(secret) in dump
    assert not any(secret.encode() in path.read_bytes() for path in (tmp_path / "brain").rglob("*") if path.is_file())

    listed = keys.listing(tmp_path)
    assert [k["name"] for k in listed] == ["acme"]
    assert "key" not in listed[0] and "hash" not in listed[0] and listed[0]["revoked_at"] is None

    assert keys.authenticate(tmp_path, secret)["name"] == "acme"
    assert keys.authenticate(tmp_path, secret + "x") is None
    assert keys.authenticate(tmp_path, "") is None
    revoked = keys.revoke(tmp_path, "acme")
    assert revoked["revoked_at"]
    assert keys.authenticate(tmp_path, secret) is None  # refused immediately
    assert keys.revoke(tmp_path, "acme")["revoked_at"] == revoked["revoked_at"]  # idempotent
    with pytest.raises(keys.UnknownKey):
        keys.revoke(tmp_path, "nobody")


def test_key_validation(tmp_path):
    keys.create(tmp_path, "one")
    with pytest.raises(keys.DuplicateKey):
        keys.create(tmp_path, "one")
    for bad in ("", "admin", "Admin", "a/b", "x" * 80, None):
        with pytest.raises(keys.InvalidKeyRequest):
            keys.create(tmp_path, bad)
    with pytest.raises(keys.InvalidKeyRequest):
        keys.create(tmp_path, "k", read_folders="Shared")
    with pytest.raises(keys.InvalidKeyRequest):
        keys.create(tmp_path, "k", read_folders=[""])      # Unfiled cannot be granted
    with pytest.raises(keys.InvalidKeyRequest):
        keys.create(tmp_path, "k", can_delete="yes")
    spaced = keys.create(tmp_path, "tidy", ["Factories  /  A"])
    assert spaced["read_folders"] == ["Factories / A"]
    assert keys.authenticate(tmp_path / "nowhere", "sbk_x") is None


def test_concurrent_key_creation_and_authentication(tmp_path):
    results, errors = {}, []

    def make(number):
        try:
            results[number] = keys.create(tmp_path, f"k{number}", [f"F / {number}"])
        except Exception as error:  # pragma: no cover - the assertion below reports it
            errors.append(error)

    threads = [threading.Thread(target=make, args=(n,)) for n in range(12)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    assert not errors and len(keys.listing(tmp_path)) == 12
    for number, created in results.items():
        assert keys.authenticate(tmp_path, created["key"])["name"] == f"k{number}"
