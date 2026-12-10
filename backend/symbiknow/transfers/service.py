"""One upload/download command implementation for HTTP, MCP and folder jobs."""

import base64
import codecs
import hashlib
import json
import os
from pathlib import Path
import uuid

from typing import Any
from symbiknow.library import storage
from symbiknow.transfers import names, staging

_STAGING_LOCK = staging.LOCK
# Advisory only: authored text above this is worth splitting by topic. Never blocks storage.
LARGE_DOCUMENT_TOKENS = 8000
# Longer files are estimated from this prefix, so a huge upload cannot stall its commit.
TOKEN_SAMPLE_BYTES = 2 * 1024**2
AUTHORED_SUFFIXES = {".md", ".markdown", ".txt", ".html", ".htm"}
AUTHORED_MIMES = {"text/markdown", "text/x-markdown", "text/plain", "text/html", "application/xhtml+xml"}


NEEDS_DESCRIPTION = ("Image stored but not searchable: Symbiknow searches text only. Add a description of what it "
                     "shows and what it is for (describe, with document_id and expected_version).")


def _is_image(metadata):
    from symbiknow.ingestion.service import is_image

    return is_image(metadata)


def _needs_description(metadata):
    return _is_image(metadata) and not metadata.get("description")


def _image_description(metadata, value):
    """The cleaned description for an image upload; other files cannot carry one."""
    description = storage.clean_description(value)
    if description and not _is_image(metadata):
        raise ValueError("description is only for images (png, jpg, webp, gif, bmp, tiff); "
                         "other files are searched by their own text")
    return description


def purge_source(data_dir, document_id):
    staging.purge_source(data_dir, document_id)



# read_text and edit_text work on whole UTF-8 text files up to this size (Markdown notes, logs, CSV, code).
MAX_TEXT_BYTES = 1024 * 1024
MAX_TEXT_EDITS = 20


def _as_text(metadata, content):
    if _is_image(metadata) or len(content) > MAX_TEXT_BYTES or b"\x00" in content:
        raise ValueError("read_text and edit_text work on text files up to 1 MiB; use download and upload instead")
    try:
        return content.decode("utf-8")
    except UnicodeDecodeError:
        raise ValueError("This file is not UTF-8 text; use download and upload instead") from None


class TransferService:
    def __init__(self, context):
        self.context = context

    def cleanup_staging(self):
        return staging.cleanup(self.context)

    def _status(self, metadata: dict) -> dict:
        head = storage.current_version(self.context.DATA_DIR, metadata["document_id"])
        result = dict(
            metadata,
            stored=True,
            current_version=head,
            searchable=False,
            indexing_status="superseded"
            if head != metadata["version"]
            else ("disabled" if self.context.STORAGE_ONLY else "pending"),
        )
        if (came_as := names.original_of(metadata.get("source"))) and metadata.get("version") == "v1":
            result["renamed_from"] = came_as  # the machine-made name it arrived with (see transfers/names.py)
        indexed = self.context.status_cache.get(metadata["document_id"])
        if indexed is None and head == metadata["version"] and not self.context.STORAGE_ONLY:
            indexed = self._indexed_status(metadata)
        if (
            head == metadata["version"]
            and not self.context.STORAGE_ONLY
            and indexed
            and indexed.get("version") == head
        ):
            result["indexing_status"] = indexed.get("status", "pending")
            result["searchable"] = (
                indexed.get("indexed_version") == head and indexed.get("status") == "indexed"
            )
            result["searchable_text"] = indexed.get("searchable_text", False)
            result["searchable_visual"] = indexed.get("searchable_visual", False)
            if indexed.get("index_error"):
                result["index_error"] = indexed["index_error"]
        if head == metadata["version"] and _needs_description(metadata):
            result["indexing_status"] = "needs_description"
            result["index_error"] = NEEDS_DESCRIPTION
        return result

    def _register_metadata(self, metadata):
        from symbiknow.search.index import get_document_status, invalidate_related_organization, register_document

        with self.context.write_lock:
            current = self.context.originals.metadata(metadata["document_id"])
            previous = get_document_status(self.context.DATA_DIR, current["document_id"])
            if previous and previous.get("version") != current["version"]:
                # Links and groups that cite the replaced version are dropped; nothing re-organizes them.
                invalidate_related_organization(self.context.DATA_DIR, current["document_id"])
            return register_document(self.context.DATA_DIR, current, self.context.STORAGE_ONLY)

    def _batch(self, files: list[dict]) -> None:
        if not 1 <= len(files) <= 32:
            raise self.context.transfer_error("Provide between 1 and 32 files per call")

    def _decode(self, value: str) -> bytes:
        if not isinstance(value, str):
            raise ValueError("content_base64 is required: base64 of the file bytes")
        if len(value) > ((self.context.MAX_CHUNK + 2) // 3) * 4:
            raise ValueError(
                "Chunk too large: send at most 256 KiB of raw bytes per item, using "
                "offset/total_size/sha256 and final=true on the last chunk"
            )
        try:
            data = base64.b64decode(value, validate=True)
        except ValueError:
            raise ValueError("content_base64 is not valid base64") from None
        if len(data) > self.context.MAX_CHUNK:
            raise ValueError("Chunk too large")
        return data

    def _request_id(self, value) -> str:
        if value is None:
            return str(uuid.uuid4())
        try:
            return str(uuid.UUID(value))
        except (TypeError, ValueError, AttributeError):
            raise ValueError(
                "request_id must be a UUID (for example from uuid4); reuse it when retrying"
            ) from None

    def _duplicates(self, saved: dict) -> list[dict]:
        """Existing documents a new upload may duplicate. Advisory: never blocks storage."""
        from symbiknow.search.index import possible_duplicates

        rows = possible_duplicates(self.context.DATA_DIR, saved)
        return [
            {
                "code": "possible_duplicate",
                "document_id": row["document_id"],
                "version": row["version"],
                "filename": row["filename"],
                "reason": "identical bytes"
                if row["sha256"] == saved["sha256"]
                else "same filename",
                "message": "A new document was created. To update an existing one instead, "
                "upload with its document_id and expected_version.",
            }
            for row in rows
        ]

    def _token_estimate(self, saved: dict) -> int | None:
        suffix = Path(saved.get("filename") or "").suffix.lower()
        mime = (saved.get("mime_type") or "").split(";", 1)[0]
        size = saved.get("size", 0)
        # A suffix wins, so a .py file sent as text/plain is still code. One token
        # covers at least one byte, so small files cannot pass the limit.
        if (
            self.context.STORAGE_ONLY
            or size <= LARGE_DOCUMENT_TOKENS
            or not (suffix in AUTHORED_SUFFIXES or (not suffix and mime in AUTHORED_MIMES))
        ):
            return None
        with self.context.originals.verified_file(saved["document_id"], saved["version"]) as (path, _):
            with path.open("rb") as handle:
                raw = handle.read(TOKEN_SAMPLE_BYTES)
        # The incremental decoder tolerates a sample cut inside one character.
        text = codecs.getincrementaldecoder("utf-8")().decode(raw, final=len(raw) == size)
        from symbiknow.embeddings.runtime import get_tokenizer

        tokens = len(get_tokenizer().encode(text, add_special_tokens=False))
        return round(tokens * size / len(raw))

    def _add_size_warning(self, result: dict) -> dict:
        """Warn about a large saved document. Advisory: a failed count just skips it."""
        warnings = result.get("warnings", [])
        if any(warning["code"] == "large_document" for warning in warnings):
            return result
        try:
            tokens = self._token_estimate(result)
        except Exception:
            return result
        if tokens is not None and tokens > LARGE_DOCUMENT_TOKENS:
            result["warnings"] = [*warnings, {
                "code": "large_document",
                "tokens": tokens,
                "message": f"The file was saved. It is about {tokens} tokens, and Symbiknow's "
                "answer checking reads about 4,000 tokens per file. Consider splitting it by topic.",
            }]
        return result

    def _guard_save(self, item):
        """Brain mode: a key saves only into folders it may write; anything else looks like a missing document."""
        from symbiknow.brain import access

        principal = access.restricted()
        if principal is None:
            return
        identity, expected = item.get("document_id"), item.get("expected_version")
        if not identity or not expected:
            raise access.AccessDenied(
                "New files must be saved into a folder this key may write: use upload_folder with that folder")
        folder = access.folder_of(identity)
        # A document that does not exist and one the key may not read fail alike, and at once.
        if folder is None or not access.covers(principal.readable, folder):
            raise storage.VersionConflict(f"Expected {expected}, found no version")
        access.require_write_folder(folder)

    def _save(self, item: dict, *, background=False) -> dict:
        self._guard_save(item)
        content = self._decode(item.get("content_base64"))
        request_id = self._request_id(item.get("request_id"))
        metadata = {
            key: item.get(key)
            for key in ("filename", "mime_type", "source", "document_id", "expected_version")
        }
        metadata["create_only"] = bool(metadata.get("document_id") and not metadata.get("expected_version"))
        if not isinstance(metadata["filename"], str) or not metadata["filename"]:
            raise ValueError("filename is required")
        if description := _image_description(metadata, item.get("description")):
            metadata["description"] = description  # absent otherwise, so older chunk receipts still match
        if item.get("offset") is None:
            if background:
                return self._save(dict(item, request_id=request_id, offset=0, total_size=len(content),
                                       sha256=hashlib.sha256(content).hexdigest(), final=True), background=True)
            metadata = names.settle(self.context.DATA_DIR, metadata, content, request_id, bool(item.get("keep_name")))
            saved = storage.save_file(
                self.context.DATA_DIR, content, request_id=request_id, **metadata
            )
            self._register_metadata(saved)
            self.context.schedule(saved["document_id"])
            return self._status(saved)
        offset = item["offset"]
        total = item.get("total_size")
        digest = item.get("sha256") or ""
        if not isinstance(offset, int) or isinstance(offset, bool) or offset < 0:
            raise ValueError("offset must be a nonnegative integer")
        if (
            not isinstance(total, int)
            or isinstance(total, bool)
            or not 0 <= total <= self.context.MAX_FILE
        ):
            raise ValueError("total_size is required and must fit the file limit")
        if len(digest) != 64 or any(char not in "0123456789abcdef" for char in digest):
            raise ValueError("A lowercase whole-file SHA-256 is required for chunks")
        if offset + len(content) > total or (not content and total != 0):
            raise ValueError("Chunk exceeds total_size or makes no progress")
        identity = dict(metadata, request_id=request_id, total_size=total, sha256=digest)
        if item.get("keep_name"):
            identity["keep_name"] = True  # only when set, so a receipt from before this field still matches
        staging.reject_deleted(self.context, identity)
        incoming = self.context.DATA_DIR / "temp"
        incoming.mkdir(parents=True, exist_ok=True)
        manifest = incoming / f"{request_id}.json"
        part = incoming / f"{request_id}.part"
        self.cleanup_staging()
        if manifest.exists():
            state = json.loads(manifest.read_text())
            if state["identity"] != identity:
                raise ValueError("request_id reused with different upload metadata")
            if state.get("result"):
                saved = state["result"]
                # A receipt binds the retry to the committed bytes, not just the
                # caller's claimed digest. Pin the receipt's version after updates.
                with self.context.originals.verified_file(
                    saved["document_id"], saved["version"]
                ) as (
                    path,
                    _,
                ):
                    with path.open("rb") as handle:
                        handle.seek(offset)
                        if handle.read(len(content)) != content:
                            raise ValueError("Retry chunk differs from already received bytes")
                return self._status(saved)
            if state.get("expired"):
                if offset != 0:
                    raise ValueError("Upload expired after 24 hours without progress; restart at offset 0 with the same request_id")
                state.pop("expired")
                from symbiknow.organization.edits import atomic
                atomic(manifest, state)
        else:
            if offset != 0:
                raise ValueError("Upload requires next offset 0")
            # Reject invalid/new work before leaving a receipt. Receipts are
            # durable identity records, not expendable staging-cache entries.
            staging.admit(self.context, part, len(content))
            state = {"identity": identity}
            temporary = manifest.with_suffix(".json.tmp")
            temporary.write_text(json.dumps(state))
            temporary.replace(manifest)
        existing = part.stat().st_size if part.exists() else 0
        if offset > existing:
            raise ValueError(f"Upload requires next offset {existing}")
        staging.admit(self.context, part, len(content) if offset == existing else 0)
        with part.open("r+b" if part.exists() else "w+b") as handle:
            if offset < existing:
                handle.seek(offset)
                if handle.read(len(content)) != content:
                    raise ValueError("Retry chunk differs from already received bytes")
            else:
                handle.seek(offset)
                handle.write(content)
                handle.flush()
                os.fsync(handle.fileno())
        # An identical retry is activity too; do not expire an actively resumed upload.
        os.utime(manifest, None)
        staging.reject_deleted(self.context, identity)
        received = part.stat().st_size
        if not item.get("final", False):
            return {
                "request_id": request_id,
                "stored": False,
                "searchable": False,
                "indexing_status": "receiving",
                "received_bytes": received,
            }
        if received != total:
            raise ValueError(f"Final chunk requires {total} bytes; received {received}")
        if background:
            from symbiknow.organization.edits import atomic
            state["queued"] = True
            atomic(manifest, state)
            return {**self.context.jobs.start("upload-commit", {"request_id": request_id}, "upload-" + request_id),
                    "request_id": request_id, "stored": False, "indexing_status": "committing", "received_bytes": received}
        return self._commit_upload(request_id)

    def commit_upload(self, request_id):
        with _STAGING_LOCK:
            result = self._commit_upload(request_id)
        return self._add_size_warning(result)

    def _commit_upload(self, request_id):
        request_id = self._request_id(request_id)
        incoming = self.context.DATA_DIR / "temp"
        manifest, part = incoming / f"{request_id}.json", incoming / f"{request_id}.part"
        state = json.loads(manifest.read_text())
        if state.get("result"):
            return self._status(state["result"])
        identity = state["identity"]
        digest = identity["sha256"]
        if part.stat().st_size != identity["total_size"]:
            raise ValueError("Staged upload size changed; retry the upload")
        metadata = {key: identity.get(key) for key in ("filename", "mime_type", "source", "document_id", "expected_version", "create_only", "description")}
        if storage._digest_path(part) != digest:
            raise ValueError("Whole-file SHA-256 mismatch")
        with part.open("rb") as handle:
            metadata = names.settle(self.context.DATA_DIR, metadata, handle.read(names.HEAD_BYTES), request_id,
                                    bool(identity.get("keep_name")))
        saved = self.context.originals.commit(part, request_id=request_id, **metadata)
        self._register_metadata(saved)
        with self.context.write_lock:
            from symbiknow.organization.edits import atomic
            state["result"] = saved
            atomic(manifest, state)
            part.unlink(missing_ok=True)
        self.context.schedule(saved["document_id"])
        result = self._status(saved)
        if not metadata.get("document_id") and (warnings := self._duplicates(saved)):
            result["warnings"] = warnings
        return result

    def _indexed_status(self, metadata):
        """The in-memory cache only covers documents reconciled since startup; fall
        back to the durable index row. Only terminal states are cached, and only into
        an empty slot, so a concurrent worker update is never overwritten."""
        from symbiknow.search.index import get_document_status

        row = get_document_status(self.context.DATA_DIR, metadata["document_id"])
        if not row or row.get("version") != metadata["version"]:
            return None
        if row.get("status") in {"indexed", "failed"}:
            self.context.status_cache.setdefault(metadata["document_id"], {key: row.get(key) for key in (
                "version", "status", "indexed_version", "searchable_text", "searchable_visual", "index_error")})
            while len(self.context.status_cache) > self.context.STATUS_CACHE_LIMIT:
                self.context.status_cache.pop(next(iter(self.context.status_cache)))
        return row

    def _not_found(self, document_id, version=None) -> str:
        if version:
            return (
                f"Document {document_id!r} has no version {version!r}, or does not exist. "
                "Request it with history=true and no version to list its versions."
            )
        return (
            f"No document with document_id {document_id!r}: it was deleted or never uploaded. "
            "Find current IDs with search."
        )

    def describe(self, document_id, expected_version, description, request_id=None) -> dict[str, Any]:
        """Save a new version of an image with the same bytes and this description (what it shows, what it is for)."""
        description = storage.clean_description(description)
        if not description:
            raise ValueError("description is required: say what the image shows and what it is for")
        if not isinstance(expected_version, str) or not expected_version:
            raise ValueError("expected_version is required: the version you last saw")
        from symbiknow.brain import access

        access.require_write_document(document_id)
        current = self.context.originals.metadata(document_id)
        if not _is_image(current):
            raise ValueError("Descriptions are for images; to change this file, upload a new version of it")
        if current["version"] != expected_version:
            raise storage.VersionConflict(f"Expected {expected_version}, found {current['version']}")
        with self.context.originals.verified_file(document_id, current["version"]) as (path, _):
            saved = storage.save_file(
                self.context.DATA_DIR, path, current["filename"], mime_type=current.get("mime_type"),
                source=current.get("source"), document_id=document_id, expected_version=expected_version,
                request_id=self._request_id(request_id), description=description)
        self._register_metadata(saved)
        self.context.schedule(saved["document_id"])
        return self._status(saved)

    def read_text(self, document_id, version=None) -> dict[str, Any]:
        """A text file's content as text, with its version, so an agent can quote or edit it without base64."""
        from symbiknow.brain import access

        access.require_read_document(document_id, version)
        current = self.context.originals.metadata(document_id, version)
        with self.context.originals.verified_file(document_id, current["version"]) as (path, _):
            text = _as_text(current, path.read_bytes())
        return dict(self._status(current), text=text)

    def edit_text(self, document_id, expected_version, edits, request_id=None) -> dict[str, Any]:
        """Save a new version of a text file with exact replacements: each edit's `old` must occur exactly once in the
        current version (after the edits before it) and becomes `new`. Like an editor: the agent never resends the
        whole file, and a stale expected_version is rejected as for uploads."""
        if not isinstance(expected_version, str) or not expected_version:
            raise ValueError("expected_version is required: the version you last read")
        from symbiknow.brain import access

        access.require_write_document(document_id)
        if not isinstance(edits, list) or not 1 <= len(edits) <= MAX_TEXT_EDITS:
            raise ValueError(f"edits must list 1 to {MAX_TEXT_EDITS} changes")
        # The edits apply to the version the agent read; save_file then rejects it if a newer version exists, unless
        # this is a retry of the same request_id, which returns the first receipt.
        head = self.context.originals.metadata(document_id)["version"]
        if head != expected_version and not request_id:
            raise storage.VersionConflict(f"Expected {expected_version}, found {head}")
        current = self.context.originals.metadata(document_id, expected_version)
        with self.context.originals.verified_file(document_id, expected_version) as (path, _):
            text = _as_text(current, path.read_bytes())
        for number, edit in enumerate(edits, 1):
            old, new = (edit or {}).get("old"), (edit or {}).get("new")
            if not isinstance(old, str) or not old or not isinstance(new, str):
                raise ValueError(f"Edit {number}: old must be nonempty text and new must be text")
            found = text.count(old)
            if found != 1 and head != expected_version:
                raise storage.VersionConflict(f"Expected {expected_version}, found {head}")
            if found != 1:
                raise ValueError(f"Edit {number}: the old text occurs {found} times in {expected_version}; "
                                 "copy it exactly from read_text and include enough of it to be unique")
            text = text.replace(old, new, 1)
        content = text.encode("utf-8")
        if len(content) > MAX_TEXT_BYTES:
            raise ValueError(f"The edited file would exceed {MAX_TEXT_BYTES} bytes; split it by topic")
        saved = storage.save_file(
            self.context.DATA_DIR, content, current["filename"], mime_type=current.get("mime_type"),
            source=current.get("source"), document_id=document_id, expected_version=expected_version,
            request_id=self._request_id(request_id))
        self._register_metadata(saved)
        self.context.schedule(saved["document_id"])
        result = self._status(saved)
        self._add_size_warning(result)
        return result

    def upload(self, files: list[dict], *, background=False) -> dict[str, Any]:
        """Store 1-32 files. Without document_id each item creates a new document; with
        document_id + expected_version it adds a version. Each item gets its own result."""
        self._batch(files)
        results = []
        for index, item in enumerate(files):
            try:
                with _STAGING_LOCK:
                    result = self._save(item, background=background)
                if result.get("stored") and not item.get("document_id"):
                    if warnings := self._duplicates(result):
                        result["warnings"] = warnings
                if result.get("stored"):
                    self._add_size_warning(result)
                results.append(dict(result, index=index))
            except Exception as exc:
                results.append(self.failure(item, exc, index))
        return {"files": results}

    def failure(self, item, exc, index=0):
        failure = {
            "index": index,
            "stored": False,
            "searchable": False,
            "request_id": item.get("request_id"),
            "filename": item.get("filename"),
            "error": self._not_found(item.get("document_id"))
            if isinstance(exc, FileNotFoundError)
            else str(exc),
        }
        if item.get("document_id"):
            failure["document_id"] = item["document_id"]
            if isinstance(exc, storage.VersionConflict) and str(exc).startswith("Expected"):
                try:
                    from symbiknow.brain import access

                    head = storage.current_version(
                        self.context.DATA_DIR, item["document_id"]
                    )
                    if head and not access.visible_document_ids([item["document_id"]]):
                        head = None  # a document this key cannot read looks like one that does not exist
                except (ValueError, storage.StorageError):
                    head = None
                if head:
                    failure["current_version"] = head
                    failure["hint"] = (
                        f"Download {head}, reconcile your change, and retry with "
                        f"expected_version={head!r} and a new request_id."
                    )
        return failure

    def commit_failure(self, request_id, error):
        manifest = self.context.DATA_DIR / "temp" / (request_id + ".json")
        item = json.loads(manifest.read_text())["identity"] if manifest.exists() else {"request_id": request_id}
        return self.failure(item, error)

    def download(self, files: list[dict]) -> dict[str, Any]:
        """Read 1-32 original files or byte ranges (base64, at most 256 KiB each). Pin the
        returned version for later ranges and verify the whole-file sha256."""
        self._batch(files)
        results = []
        for item in files:
            try:
                from symbiknow.brain import access

                access.require_read_document(item.get("document_id"), item.get("version"))
                offset = 0 if item.get("offset") is None else item["offset"]
                length = self.context.MAX_CHUNK if item.get("length") is None else item["length"]
                if not isinstance(offset, int) or isinstance(offset, bool) or offset < 0:
                    raise ValueError("offset must be a nonnegative integer")
                if (
                    not isinstance(length, int)
                    or isinstance(length, bool)
                    or not 1 <= length <= self.context.MAX_CHUNK
                ):
                    raise ValueError(
                        f"length must be between 1 and {self.context.MAX_CHUNK}; read larger files in ranges"
                    )
                try:
                    with storage.verified_ranges(self.context.DATA_DIR, item["document_id"], item.get("version")) as (reader, metadata):
                        chunk = reader.read(offset, length)
                except storage.RangeNotReady as pending:
                    metadata = pending.metadata
                    job = self.context.jobs.start("original-range", {"item": dict(item, version=metadata["version"])})
                    results.append({**job, "document_id": metadata["document_id"], "version": metadata["version"]})
                    continue
                result = dict(
                    self._status(metadata),
                    content_base64=base64.b64encode(chunk).decode("ascii"),
                    offset=offset,
                    returned_bytes=len(chunk),
                    eof=offset + len(chunk) == metadata["size"],
                )
                if item.get("include_versions") or item.get("history"):
                    try:
                        page = self.context.originals.history_page(
                            item["document_id"], offset=0 if item.get("history_offset") is None else item["history_offset"],
                            limit=30 if item.get("history_limit") is None else item["history_limit"], head=item.get("history_head"))
                    except FileNotFoundError:
                        if item.get("history_head") is None:
                            raise
                        raise ValueError(
                            f"history_head {item['history_head']!r} is not a version of document "
                            f"{item['document_id']!r}; restart history paging without history_head"
                        ) from None
                    result["versions"] = sorted(page.pop("versions"), key=lambda value: int(value["version"][1:]))
                    result["versions_page"] = page
                results.append(result)
            except FileNotFoundError:
                results.append(
                    {
                        "document_id": item.get("document_id"),
                        "error": self._not_found(item.get("document_id"), item.get("version")),
                    }
                )
            except Exception as exc:
                results.append({"document_id": item.get("document_id"), "error": str(exc)})
        return {"files": results}
