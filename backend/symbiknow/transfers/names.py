"""Readable names for new notes that arrive with a machine-made one.

An agent that saves a note sometimes names it after the Job: ``2026-11-27-01a21d42-c02.md`` (a date, a Job ID, a part
number). In the file list nobody can tell what that is without opening it. A *new* text file with such a name is
saved under its own title instead (its front-matter title, first heading or first line), made unique among the
library's file names ("Launch lessons (2).md"), and the name it came with is kept in the file's source
(``original name: 2026-11-27-01a21d42-c02.md``), so nothing is lost.

Only a name that looks like an ID is replaced. A name a person or program chose on purpose (``preferences.md``,
``job-summary-2026-12-08-fix-142-ab12cd.md``, ``digest.md``) is never touched, and neither is a new version of an
existing document. A retry of the same upload (same request ID) keeps the name the first try got, so receipts match.
"""

import re
from pathlib import PurePosixPath

from symbiknow.library import storage

TEXT_SUFFIXES = {".md", ".markdown", ".txt"}
HEAD_BYTES = 16 * 1024  # the title is looked for in the first lines only
MAX_TITLE = 60
MARK = "original name: "

_HEX = r"(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{6,}"  # an ID has both digits and letters; a word or a number does not
_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
_OPAQUE = re.compile(rf"^(?:\d{{4}}-\d{{2}}-\d{{2}}[-_ ])?(?:{_UUID}|{_HEX})(?:[-_ ][a-z]?\d{{1,4}})*$", re.I)
_DATE_LEAD = re.compile(r"^\d{4}-\d{2}-\d{2}\s*[·:|–—-]*\s*")
_FORBIDDEN = re.compile(r"[\\/›<>|?*\"\x00-\x1f\x7f]")
_LINK = re.compile(r"!?\[([^\]]*)\]\([^)]*\)")
_TAG = re.compile(r"<[^>]*>")


def is_opaque(filename):
    """True for a name made of a date, an ID and a part number only."""
    path = PurePosixPath(filename)
    return path.suffix.lower() in TEXT_SUFFIXES and bool(_OPAQUE.match(path.stem))


def _front_matter(lines):
    """(the title in a leading ``---`` block or None, the lines after that block)."""
    if not lines or lines[0].strip() != "---":
        return None, lines
    for end in range(1, min(len(lines), 40)):
        if lines[end].strip() in ("---", "..."):
            for line in lines[1:end]:
                found = re.match(r"title:\s*(.+)$", line.strip(), re.I)
                if found:
                    return found.group(1).strip("'\" "), lines[end + 1:]
            return None, lines[end + 1:]
    return None, lines


def _tidy(text):
    """One line of plain words: no markdown marks, no leading date, no characters a file name cannot hold."""
    text = _TAG.sub(" ", _LINK.sub(r"\1", text))
    text = re.sub(r"^\s*(?:#{1,6}|[-*+>]|\d+[.)])\s+", "", text)
    text = text.replace("`", "").replace("*", "").replace("_", " ")
    text = _DATE_LEAD.sub("", text.strip())
    text = text.replace(":", " -")
    text = " ".join(_FORBIDDEN.sub(" ", text).split()).strip(" .-")
    if len(text) > MAX_TITLE:
        text = text[:MAX_TITLE].rsplit(" ", 1)[0].strip(" .-,;") or text[:MAX_TITLE]
    return text if re.search(r"[^\W_]{2}", text) else None


def title_of(text):
    """The note's own title as a plain name, or None when it has no usable line."""
    lines = text.lstrip("﻿").splitlines()[:120]
    title, lines = _front_matter(lines)
    if title and (tidy := _tidy(title)):
        return tidy
    fenced, first = False, None
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("```"):
            fenced = not fenced
            continue
        if fenced or not stripped or stripped.startswith(("<!--", "---", "|", "===")):
            continue
        if re.match(r"#{1,3}\s", stripped):
            return _tidy(stripped) or None
        if first is None:
            first = stripped
    return _tidy(first) if first else None


def _candidates(stem, suffix, count=40):
    yield stem + suffix
    for number in range(2, count + 2):
        yield f"{stem} ({number}){suffix}"


def settle(data_dir, metadata, head, request_id):
    """``metadata`` for a new upload, with a readable file name when it came with a machine-made one.

    ``head`` is the file's first bytes. The result is ``metadata`` itself when nothing changes."""
    filename = metadata.get("filename")
    if metadata.get("document_id") or not isinstance(filename, str) or not is_opaque(filename):
        return metadata
    storage.init_storage(data_dir)
    again = storage.upload_document_id(request_id)
    if storage.current_version(data_dir, again):  # a retry: the first try already chose
        first = storage.read_metadata(data_dir, again)
        return dict(metadata, filename=first["filename"], source=first.get("source"))
    title = title_of(head[:HEAD_BYTES].decode("utf-8", "ignore"))
    if not title:
        return metadata
    from symbiknow.search.index import filenames_taken

    suffix = PurePosixPath(filename).suffix.lower()
    options = list(_candidates(title, suffix))
    taken = filenames_taken(data_dir, options)
    name = next((option for option in options if option not in taken), f"{title} ({again[:8]}){suffix}")
    source = metadata.get("source")
    return dict(metadata, filename=name, source=f"{source} · {MARK}{filename}" if source else MARK + filename)


def original_of(source):
    """The name a file came with before it was renamed here, or None."""
    if isinstance(source, str) and MARK in source:
        return source.rsplit(MARK, 1)[1].strip() or None
    return None
