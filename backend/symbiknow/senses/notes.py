"""Notes on lines: the brain's memory, pinned to exact lines and checked by agents or people.

When a saved version changes a fact (the change judge marks an edited line "changed", e.g. port 8765 -> 9000), every
other current line in the library that still states the old detail on the same topic gets an open note:
"may be outdated: setup.md v4 now says ...". Agents can also leave their own notes (conclude). A note's life:

  open -> applied   the line was edited so it no longer says the old detail, or someone checked and applied it
       -> rejected  someone checked it and said why it does not apply
       -> orphan    the line was deleted
  An open note follows its line to each new version of its document.

Files stay the only truth: notes never change a file. No author may check their own note. Derived data: losing the
store only loses notes.
"""

import hashlib
import json
import re

from symbiknow.senses import store

# Words split at ":" and "/" (a URL's port is its own word) but keep dotted values whole (127.0.0.1, v2.1).
WORD = re.compile(r"[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*")
# A removed word is a usable detail when it carries a value or a name, not a common word.
STOPWORDS = frozenset("""a an and are as at be by for from has have in is it its of on or that the this to was were
will with not no yes can may must should use uses used""".split())
# Eyes cosine between the changed line and a candidate line that still has the removed detail: same topic.
# Checked by hand on 4 real edits in Ben's library copy (port 8700, window 512, file mode 0600, 1,300 MHz):
# at 0.6 one right note and 5 misses (other lines about the :8700 server scored 0.47-0.58); at 0.45 six right notes
# and one false alarm (0.56, another "512"). A small sample: a note only asks someone to check.
TOPIC_SIMILARITY = 0.45
MAX_NOTES_PER_CHANGE = 20
MAX_CHANGES = 50  # changed lines per saved version that may create notes
STATUSES = ("open", "applied", "rejected", "orphan")


def _words(text):
    return [w.lower() for w in WORD.findall(text)]


# A plain word ("scene", "again", "login", "factory") is shared by many unrelated lines: on Factory Anything's real
# Brain (2026-11-30) 106 of 147 open notes rested only on such words, and 18 of 20 checked by hand were wrong. A detail
# is a value or a name: it has a digit (8765, v2.1, python3), joins parts (promo.mp4, fa-product-facts, fa_dev) or carries
# capitals inside or throughout (LUFS, FastAPI, iPhone). A capital first letter alone is not enough: sentences start
# with one.
def _specific(raw):
    if any(c.isdigit() for c in raw) or any(c in "._-" for c in raw):
        return True
    letters = [c for c in raw if c.isalpha()]
    return len(letters) >= 2 and (all(c.isupper() for c in letters) or any(c.isupper() for c in raw[1:]))


def _detail(word, raw=None):
    """Whether a removed word (lower case; ``raw`` as written) is specific enough to look for in other lines."""
    raw = word if raw is None else raw
    return len(word) >= 2 and word not in STOPWORDS and _specific(raw)


# Dates and small bare numbers are shared by many unrelated lines. Stress test on 35 real fact edits in Ben's library
# copy (2026-11-26): 56 hand-checked notes went from 40 right / 16 wrong to 37 right / 1 wrong (the 3 lost were on test
# copies of the edited line); 20 date edits went from 125 notes to 20. A small number still counts when a unit says
# what it measures ("+12%", "48 GB", "75 ms").
YEAR_OR_DATE = re.compile(r"(?:19|20)\d\d(?:[-./]\d{1,2}){0,2}|\d{1,2}[-./]\d{1,2}[-./](?:19|20)?\d\d")
MONTH = re.compile(r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?", re.I)
UNIT = re.compile(r"\s?(?:%|x\b|[kmgt]i?b\b|ms\b|s\b|sec|min|h\b|tok|k\b|°|gbps|mhz|ghz|fps|px)", re.I)


def _small_number(word, text, start, end):
    """None for a usable detail; "" to skip it (a year, a date, a bare 1-2 digit number such as a day, a list
    position or a time part); else the unit that makes a small number specific ("px" in "32 px")."""
    if YEAR_OR_DATE.fullmatch(word):
        return ""
    if not (word.isdigit() and len(word) <= 2):
        return None
    before, after = text[max(0, start - 6):start], text[end:end + 8]
    if MONTH.search(before.split()[-1] if before.split() else "") or MONTH.match(after.strip()):
        return ""
    unit = UNIT.match(after)
    return unit.group().strip().lower() if unit else ""


def _removed(old, new):
    """[(word, unit or None)] the edit removed; a unit means other lines match only with that same unit."""
    after = set(_words(new))
    seen, out = set(), []
    for match in WORD.finditer(old):
        raw = match.group()
        word = raw.lower()
        if word in after or word in seen or not _detail(word, raw):
            continue
        unit = _small_number(word, old, match.start(), match.end())
        if unit == "":
            continue
        seen.add(word)
        out.append((word, unit))
    return out


def removed_details(old, new):
    """Specific words the edit removed (values, versions, names), e.g. ["8765"] for port 8765 -> 9000."""
    return [word for word, _ in _removed(old, new)]


def _with_unit(word, unit):
    """Pattern for a small number with its unit; "GB" also matches "GiB", "tok" matches "tokens"."""
    unit = re.sub(r"^([kmgt])i?b$", r"\1i?b", re.escape(unit))
    return re.compile(rf"(?<![\w.]){word}\s?{unit}", re.I)


def _states(line, words, details):
    """The removed details this line still states (a unit-bound number only with the same unit)."""
    return [word for word, unit in details if (word in words if unit is None else _with_unit(word, unit).search(line))]


def _note_id(*parts):
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False).encode()).hexdigest()[:20]


def _similar(anchor, candidates):
    """Eyes cosine of each candidate to the anchor line; None when Eyes is unavailable (then tokens decide)."""
    from symbiknow import senses

    if not candidates or not senses.available("eyes"):
        return None
    vectors = senses.embed_passages([(None, anchor)] + [(None, c) for c in candidates])
    return [float(vectors[0] @ v) for v in vectors[1:]]


def affected_lines(data_dir, old, new, *, exclude=None, limit=MAX_NOTES_PER_CHANGE):
    """Current lines anywhere in the library that still state what `old` said and `new` no longer does.

    Used for ripple notes after a save and by the `imagine` tool before an edit. exclude: (document_id, line) pairs."""
    details = _removed(old, new)
    if not details:
        return []
    added = set(_words(new)) - set(_words(old))
    from symbiknow.library.storage import heads_many

    stored = store.current_lines(data_dir)
    heads = heads_many(data_dir, list(stored)) if stored else {}
    found = []
    for document_id, (version, filename, lines) in stored.items():
        if heads.get(document_id) != version:
            continue  # deleted, or its newest version is not indexed yet
        for index, line in enumerate(lines):
            if exclude and (document_id, line) in exclude:
                continue
            words = set(_words(line))
            stated = _states(line, words, details)
            if not stated:
                continue
            if added and added <= words:
                continue  # already states the new value
            found.append({"document_id": document_id, "version": version, "filename": filename, "line": line,
                          "line_number": index + 1, "details": stated})
    from symbiknow.brain import access

    if access.restricted() is not None:  # brain mode: lines in other keys' folders are not shown (before the limit)
        visible = access.visible_document_ids({f["document_id"] for f in found})
        found = [f for f in found if f["document_id"] in visible]
    scores = _similar(old, [f["line"] for f in found])
    if scores is not None:
        for item, score in zip(found, scores):
            item["similarity"] = round(score, 3)
        found = [f for f in found if f["similarity"] >= TOPIC_SIMILARITY]
        found.sort(key=lambda f: -f["similarity"])
    return found[:limit]


def ripple(data_dir, payload):
    """Open notes for the changed lines of one saved version (payload from changes.record_version)."""
    created = 0
    changed = [i for i in payload.get("items", []) if i["kind"] == "changed"][:MAX_CHANGES]
    own = {(payload["document_id"], i.get("new")) for i in payload.get("items", []) if i.get("new")}
    for item in changed:
        for hit in affected_lines(data_dir, item["old"], item["new"], exclude=own):
            proof = {"document_id": payload["document_id"], "version": payload["version"],
                     "previous": payload["previous"], "filename": payload.get("filename", ""),
                     "old": item["old"], "new": item["new"]}
            created += store.save_note(data_dir, {
                "id": _note_id(hit["document_id"], hit["line"], "may_be_outdated", item["old"], item["new"]),
                "document_id": hit["document_id"], "version": hit["version"], "line": hit["line"],
                "line_number": hit["line_number"], "kind": "may_be_outdated", "status": "open", "author": "brain",
                "message": (f"May be outdated: {proof['filename'] or 'another file'} {payload['version']} changed "
                            f"“{item['old']}” to “{item['new']}”. Check whether this line needs the same change."),
                "details": hit["details"], "similarity": hit.get("similarity"), "proof": proof,
            })
    return created


RECHECK_REASON = ("Closed by the Brain itself: under the stricter rules of 2026-11-30 this change no longer makes a note "
                  "(the two lines were too unlike to be one edit, or the line shares only a common word with it).")


def still_noted(note):
    """Whether an open "may be outdated" note would still be made today (same pairing and detail rules as ripple)."""
    import difflib

    from symbiknow.senses.changes import PAIR_MIN

    proof = note.get("proof") or {}
    old, new, line = proof.get("old"), proof.get("new"), note.get("line")
    if not (isinstance(old, str) and isinstance(new, str) and isinstance(line, str)):
        return True  # nothing to judge it by: leave it to a person
    if difflib.SequenceMatcher(None, old, new, autojunk=False).ratio() < PAIR_MIN:
        return False
    return bool(_states(line, set(_words(line)), _removed(old, new)))


def recheck_open(data_dir):
    """Close (rejected, with the reason) the Brain's own open notes that today's rules would not make. Agents' notes and
    notes people already checked are never touched. Returns how many were closed; safe to run at every start."""
    closed = 0
    for note in store.notes(data_dir, status="open", limit=100_000):
        if note.get("kind") != "may_be_outdated" or note.get("author") != "brain" or still_noted(note):
            continue
        if store.update_note(data_dir, note["id"], status="rejected", resolved_by="brain-recheck",
                             reason=RECHECK_REASON):
            closed += 1
    return closed


def follow(data_dir, document_id, version, old_lines, new_lines, edits):
    """Move this document's open notes to its new version, close the ones the edit fixed, orphan deleted lines."""
    current = set(new_lines)
    edited = {o: n for o, n in edits if o is not None and n is not None}
    for note in store.notes(data_dir, document_id=document_id, status="open"):
        line = note["line"]
        if line in current:
            store.update_note(data_dir, note["id"], version=version, line_number=new_lines.index(line) + 1)
        elif line in edited:
            replacement = edited[line]
            still = set(note.get("details") or []) & set(_words(replacement))
            if note["kind"] == "may_be_outdated" and not still:
                store.update_note(data_dir, note["id"], status="applied", version=version, line=replacement,
                                  resolved_by="edit", resolved_version=version,
                                  reason="The line was edited and no longer says the old detail.")
            else:
                store.update_note(data_dir, note["id"], version=version, line=replacement)
        else:
            store.update_note(data_dir, note["id"], status="orphan", resolved_version=version,
                              reason="The line was deleted.")


def conclude(data_dir, document_id, version, line, message, author, proof=None):
    """An agent's own note on a line (a thought for others to check). Returns the note."""
    if not isinstance(author, str) or not author.strip():
        raise ValueError("author is required: who is leaving this note")
    if not isinstance(message, str) or not message.strip() or len(message) > 2000:
        raise ValueError("message is required, at most 2000 characters")
    from symbiknow.brain import access

    try:
        access.require_write_document(document_id)
    except access.NotVisible:
        raise ValueError(f"No stored lines for {document_id} {version}; use a current, indexed version") from None
    lines = store.lines_for(data_dir, document_id, version)
    if lines is None:
        raise ValueError(f"No stored lines for {document_id} {version}; use a current, indexed version")
    if line not in lines:
        raise ValueError("line must be one exact line of that version")
    note = {"id": _note_id(document_id, line, "agent", author, message), "document_id": document_id,
            "version": version, "line": line, "line_number": lines.index(line) + 1, "kind": "agent",
            "status": "open", "author": author.strip(), "message": message.strip(), "details": [],
            "proof": proof or {}}
    if written_by := access.current_written_by():
        note["written_by"] = written_by  # brain mode: which key and actor wrote this note
    store.save_note(data_dir, note)
    return store.note(data_dir, note["id"])


def check(data_dir, note_id, outcome, reason, by):
    """Mark a note applied or rejected. Nobody checks their own note."""
    if outcome not in {"applied", "rejected"}:
        raise ValueError("outcome must be applied or rejected")
    if not isinstance(by, str) or not by.strip():
        raise ValueError("by is required: who checked the note")
    if not isinstance(reason, str) or not reason.strip():
        raise ValueError("reason is required")
    note = store.note(data_dir, note_id)
    if note is None:
        raise FileNotFoundError(f"No note {note_id}")
    from symbiknow.brain import access

    access.require_write_document(note["document_id"], message=f"No note {note_id}")
    if note["status"] != "open":
        raise ValueError(f"Note is already {note['status']}")
    if note["author"] == by.strip():
        raise ValueError("Nobody checks their own note; ask another agent or a person")
    checker = {"resolved_written_by": wb} if (wb := access.current_written_by()) else {}
    store.update_note(data_dir, note_id, status=outcome, resolved_by=by.strip(), reason=reason.strip(), **checker)
    return store.note(data_dir, note_id)


def listing(data_dir, document_id=None, status="open", limit=100):
    """Notes on current documents (a deleted document's notes are hidden), newest first."""
    from symbiknow.library.storage import metadata_many

    if status is not None and status not in STATUSES:
        raise ValueError(f"status must be one of {', '.join(STATUSES)}")
    if not 1 <= int(limit) <= 500:
        raise ValueError("limit must be between 1 and 500")
    from symbiknow.brain import access

    scoped = access.restricted() is not None
    found = store.notes(data_dir, document_id=document_id, status=status, limit=5000 if scoped else int(limit))
    if scoped:  # brain mode: only notes on documents the key reads, filtered before the limit
        visible = access.visible_document_ids({n["document_id"] for n in found})
        found = [n for n in found if n["document_id"] in visible][:int(limit)]
    heads = metadata_many(data_dir, sorted({n["document_id"] for n in found})) if found else {}
    found = [dict(n, filename=head.get("filename", ""), mime_type=head.get("mime_type", "text/plain"))
             for n in found if (head := heads.get(n["document_id"]))]  # current name: renames show at once
    return {"notes": found, "count": len(found)}


def changed_since(data_dir, since, limit=50):
    """What changed in the library since an ISO-8601 time: each saved version with its changed facts."""
    from datetime import datetime, timezone

    try:
        moment = datetime.fromisoformat(str(since).replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("since must be an ISO-8601 time, e.g. 2026-11-26T09:00:00Z") from exc
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    if not 1 <= int(limit) <= 200:
        raise ValueError("limit must be between 1 and 200")
    from symbiknow.brain import access
    from symbiknow.library import storage

    scoped = access.restricted() is not None
    rows = store.changes_since(data_dir, int(moment.timestamp() * 1e9), 5000 if scoped else int(limit))
    if scoped:  # brain mode: only versions of documents the key reads, filtered before the limit
        visible = access.visible_document_ids({d for d, _, _ in rows})
        rows = [row for row in rows if row[0] in visible][:int(limit)]
    metadata = storage._read_metadata_many(data_dir, [(d, v) for d, v, _ in rows]) if rows else {}
    out = []
    for document_id, version, payload in rows:
        changed = [{"old": i["old"], "new": i["new"]} for i in payload.get("items", []) if i["kind"] == "changed"]
        item = {"document_id": document_id, "version": version, "previous": payload.get("previous"),
                "filename": payload.get("filename", ""), "counts": payload.get("counts", {}),
                "changed": changed[:20], "notes_created": payload.get("notes_created", 0)}
        if written_by := (metadata.get((document_id, version)) or {}).get("written_by"):
            item["written_by"] = written_by
        out.append(item)
    return {"since": moment.isoformat(), "versions": out, "count": len(out)}


def focus(data_dir, task, limit=5):
    """Related passages for a task (hybrid search on Eyes) plus the open notes on those documents."""
    from symbiknow.search.index import find_documents

    if not isinstance(task, str) or not task.strip():
        raise ValueError("task is required")
    if not 1 <= int(limit) <= 20:
        raise ValueError("limit must be between 1 and 20")
    from symbiknow.library.storage import metadata_many

    items = []
    found = find_documents(data_dir, task.strip(), mode="hybrid", limit=int(limit))
    heads = metadata_many(data_dir, [m["document_id"] for m in found]) if found else {}
    for match in found:
        open_notes = store.notes(data_dir, document_id=match["document_id"], status="open", limit=20)
        head = heads.get(match["document_id"]) or {}
        # Brain mode: who saved the version these passages come from.
        writer = {"written_by": head["written_by"]} if head.get("version") == match["version"] and head.get("written_by") else {}
        items.append({"document_id": match["document_id"], "version": match["version"],
                      "filename": match.get("filename", ""), **writer,
                      "passages": [{"evidence_id": e["evidence_id"], "text": e["text"]}
                                   for e in match.get("evidence", [])[:3]],
                      "open_notes": [{k: n.get(k) for k in ("id", "line", "line_number", "kind", "message", "author")}
                                     for n in open_notes]})
    return {"task": task.strip(), "documents": items}
