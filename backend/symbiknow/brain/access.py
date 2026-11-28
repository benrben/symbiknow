"""Brain access control: who is calling, which folders they may read or write, and who wrote what.

Transports (HTTP middleware, the MCP middleware, job workers) only resolve a Principal and install it with use().
Everything below enforces on the server: tool and service code asks this module. With brain mode off nothing here
restricts anything and nothing extra is recorded, so Ben's own app behaves as before.

A folder scope grants that exact folder plus descendants, matched on " / " segments, exact and case-sensitive:
"Factories / A" covers "Factories / A / x" but not "Factories / AB". Unfiled documents (folder "") are admin-only.
"""

from __future__ import annotations

import hmac
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from typing import Mapping

try:
    from mcp.server.mcpserver.exceptions import ToolError
except ImportError:  # domain-only installs (the CI read-path benchmark) have no MCP SDK; MCP callers always do
    class ToolError(Exception):
        """Stand-in so AccessDenied stays importable without the MCP SDK."""

from symbiknow.brain import keys
from symbiknow.brain.config import admin_token, brain_mode

ADMIN = "admin"
SYSTEM = "system"
ACTOR_HEADER = "x-brain-actor"
MAX_ACTOR = 500


class AccessDenied(ToolError, ValueError):
    """The caller is known but this key may not do this (also: no key at all)."""


class NotVisible(FileNotFoundError):
    """A document the caller may not read; worded exactly like a document that does not exist."""


@dataclass(frozen=True)
class Principal:
    key: str
    admin: bool = False
    read_folders: tuple[str, ...] = ()
    write_folders: tuple[str, ...] = ()
    can_delete: bool = False
    actor: str | None = None

    @property
    def readable(self) -> tuple[str, ...]:
        """Write access implies read access for the same folders."""
        return tuple(dict.fromkeys((*self.read_folders, *self.write_folders)))


_CURRENT: ContextVar[Principal | None] = ContextVar("brain_principal", default=None)
_TRUSTED: ContextVar[bool] = ContextVar("brain_trusted", default=False)


def enabled() -> bool:
    return brain_mode()


# --- scope matching ---------------------------------------------------------------------------------------------


def covers(roots, folder: str) -> bool:
    """True when folder is one of the roots or lies below one, on whole " / " segments (never for Unfiled)."""
    if not folder:
        return False
    return any(folder == root or folder.startswith(root + " / ") for root in roots)


# --- the actor header ---------------------------------------------------------------------------------------------


def parse_actor(raw) -> dict:
    """{"actor", "factory", "job", "agent", "person"} from "factory=<id>; job=<id>; agent=<name>" or "person"."""
    parsed = {"actor": None, "factory": None, "job": None, "agent": None, "person": False}
    if not isinstance(raw, str):
        return parsed
    text = "".join(ch for ch in raw if ch >= " " and ch != "\x7f").strip()[:MAX_ACTOR]
    if not text:
        return parsed
    parsed["actor"] = text
    if text.lower() == "person":
        parsed["person"] = True
        return parsed
    for part in text.split(";"):
        name, _, value = part.partition("=")
        name, value = name.strip().lower(), value.strip()
        if name in ("factory", "job", "agent") and value:
            parsed[name] = value
    return parsed


def written_by_of(principal: Principal) -> dict:
    return {"key": principal.key, **parse_actor(principal.actor)}


def current() -> Principal | None:
    return _CURRENT.get()


def current_written_by() -> dict | None:
    """Who is writing right now, for stamping onto saved versions and notes; None when brain mode is off."""
    principal = _CURRENT.get()
    return written_by_of(principal) if enabled() and principal is not None else None


@contextmanager
def use(principal: Principal | None):
    token = _CURRENT.set(principal)
    try:
        yield principal
    finally:
        _CURRENT.reset(token)


@contextmanager
def trusted():
    """Internal steps of an already-checked operation: scope checks are skipped, the writer stays recorded."""
    token = _TRUSTED.set(True)
    try:
        yield
    finally:
        _TRUSTED.reset(token)


@contextmanager
def system():
    """Internal work for the whole library (shared caches, recovery): unrestricted and recorded as "system"."""
    with use(Principal(SYSTEM, admin=True)):
        yield


# --- resolving callers ----------------------------------------------------------------------------------------


def _data_dir():
    from symbiknow.core.application import current_application

    return current_application().DATA_DIR


def bearer(headers: Mapping) -> str | None:
    value = headers.get("authorization") or ""
    scheme, _, secret = value.partition(" ")
    secret = secret.strip()
    return secret if scheme.lower() == "bearer" and secret else None


def is_admin_secret(secret: str | None) -> bool:
    token = admin_token()
    return bool(secret and token and hmac.compare_digest(secret.encode("utf-8"), token.encode("utf-8")))


def resolve(headers: Mapping) -> Principal | None:
    """The caller named by Authorization (admin token or an active key) and X-Brain-Actor, or None."""
    secret = bearer(headers)
    if secret is None:
        return None
    actor = headers.get(ACTOR_HEADER)
    if is_admin_secret(secret):
        return Principal(ADMIN, admin=True, actor=actor)
    record = keys.authenticate(_data_dir(), secret)
    if record is None:
        return None
    return Principal(record["name"], False, tuple(record["read_folders"]), tuple(record["write_folders"]),
                     bool(record["can_delete"]), actor)


def job_owner() -> dict | None:
    """What a job records about its starter (kept in the job payload, never in its arguments)."""
    principal = _CURRENT.get()
    if not enabled() or principal is None:
        return None
    return {"key": principal.key, "written_by": written_by_of(principal)}


def principal_for_job(owner) -> Principal | None:
    """The principal a background worker acts as: the starter, with the scopes its key has now."""
    if not enabled():
        return None
    if not owner:
        return Principal(SYSTEM, admin=True)
    actor = (owner.get("written_by") or {}).get("actor")
    if owner["key"] in (ADMIN, SYSTEM):
        return Principal(owner["key"], admin=True, actor=actor)
    record = keys.get(_data_dir(), owner["key"])
    if record is None or record["revoked_at"] is not None:
        raise AccessDenied("The key that started this job was revoked")
    return Principal(record["name"], False, tuple(record["read_folders"]), tuple(record["write_folders"]),
                     bool(record["can_delete"]), actor)


# --- checks used by tools and services ----------------------------------------------------------------------


def require() -> Principal | None:
    """The caller of a tool. Raises when brain mode is on and nobody authenticated; None when brain mode is off."""
    if not enabled():
        return None
    principal = _CURRENT.get()
    if principal is None:
        raise AccessDenied("Authentication required: send Authorization: Bearer <key>")
    return principal


def restricted() -> Principal | None:
    """The key whose scopes limit this call, or None when anything is allowed (brain off, admin, trusted step)."""
    if not enabled() or _TRUSTED.get():
        return None
    principal = _CURRENT.get()
    return None if principal is None or principal.admin else principal


def readable_roots() -> list[str] | None:
    """Folder roots a search or listing may touch; None for no limit. A key with no folders gets an empty list."""
    principal = restricted()
    return None if principal is None else list(principal.readable)


def can_read(folder: str) -> bool:
    principal = restricted()
    return principal is None or covers(principal.readable, folder)


def can_write(folder: str) -> bool:
    principal = restricted()
    return principal is None or covers(principal.write_folders, folder)


def filter_matches(matches):
    """Search matches the caller may read (by the folder each match carries)."""
    principal = restricted()
    if principal is None:
        return matches
    return [m for m in matches if covers(principal.readable, m.get("folder", ""))]


def require_write_folder(folder: str):
    principal = restricted()
    if principal is not None and not covers(principal.write_folders, folder):
        raise AccessDenied(
            f"This key cannot write to folder {folder!r}"
            + (f"; its writable folders are {', '.join(repr(f) for f in principal.write_folders)}"
               if principal.write_folders else "; it has no writable folders"))


def folder_of(document_id: str) -> str | None:
    """The effective folder of a stored document ("" for Unfiled), or None when it does not exist."""
    from symbiknow.library import storage
    from symbiknow.organization import edits
    from symbiknow.search.index import document_statuses

    root = _data_dir()
    if storage.current_version(root, document_id) is None:
        return None
    manual = edits.override(root, document_id)
    if manual is not None:
        return manual.get("folder", "")
    state = document_statuses(root, [document_id]).get(document_id)
    return (state or {}).get("folder", "")


def _hide(document_id, version=None, message=None):
    raise NotVisible(message or f"Document {document_id} {version or 'head'} not found")


def require_read_document(document_id: str, version=None, message=None):
    """Refuse a document outside the key's read folders exactly as if it did not exist."""
    principal = restricted()
    if principal is None:
        return
    folder = folder_of(document_id)
    if folder is not None and not covers(principal.readable, folder):
        _hide(document_id, version, message)


def require_write_document(document_id: str, version=None, message=None) -> str | None:
    """Require write access to the document's current folder; returns that folder (None if it does not exist)."""
    principal = restricted()
    if principal is None:
        return None
    folder = folder_of(document_id)
    if folder is None:
        return None
    if not covers(principal.readable, folder):
        _hide(document_id, version, message)
    if not covers(principal.write_folders, folder):
        raise AccessDenied(f"This key can read but not change documents in folder {folder!r}")
    return folder


def require_delete_document(document_id: str, message="Document not found"):
    principal = restricted()
    if principal is None:
        return
    folder = folder_of(document_id)
    if folder is not None and not covers(principal.readable, folder):
        _hide(document_id, message=message)
    if folder is None:
        return
    if not principal.can_delete:
        raise AccessDenied("This key may not delete files (can_delete is false)")
    if not covers(principal.write_folders, folder):
        raise AccessDenied(f"This key can read but not delete documents in folder {folder!r}")


def visible_document_ids(document_ids) -> set[str]:
    """The ids among document_ids the caller may read; documents that do not exist are left out."""
    principal = restricted()
    ids = list(dict.fromkeys(document_ids))
    if principal is None:
        return set(ids)
    from symbiknow.library import storage
    from symbiknow.organization import edits
    from symbiknow.search.index import document_statuses

    root = _data_dir()
    heads = storage.heads_many(root, ids) if ids else {}
    found = [i for i in ids if heads.get(i)]
    manual = edits.overrides(root, found) if found else {}
    states = {}
    for start in range(0, len(found), 800):
        states.update(document_statuses(root, found[start:start + 800]))
    allowed = set()
    for identity in found:
        folder = manual[identity].get("folder", "") if identity in manual else (states.get(identity) or {}).get("folder", "")
        if covers(principal.readable, folder):
            allowed.add(identity)
    return allowed


def require_job_visible(owner):
    """A key sees only the jobs it started; a job it may not see is reported as unknown."""
    principal = restricted()
    if principal is not None and (not owner or owner.get("key") != principal.key):
        raise FileNotFoundError("Job not found")


def binding() -> str | None:
    """Folded into continuation bindings so one key's continuation cannot serve another."""
    principal = restricted()
    return None if principal is None else principal.key + "|" + "|".join(principal.readable)

