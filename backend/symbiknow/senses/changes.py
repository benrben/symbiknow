"""Changed facts between two versions of one document (sense "change"), recorded when a version is indexed.

Every indexed version keeps its text lines in <data>/senses/changes.sqlite3. When a newer version is indexed, its
lines are lined up with the previous version's (difflib), each edited line is paired with the closest old line, and
the change judge decides: "changed" (the old line is now out of date) or "same_fact" (reworded, explained, cut).
Lines with no partner are "added" or "removed". Measured on Ben's 733 version-history edits: 86.7% of changed
details caught, 22.3% false alarms, 83.6% right (a code rule that compares numbers gets 61.9%).

This is derived data: deleting the file only loses change lists of past saves. Failures never fail indexing.
"""

import difflib
import logging

from symbiknow import senses
from symbiknow.senses import store

LOG = logging.getLogger(__name__)
# The least likeness (difflib ratio) for an old and a new line to count as one edited line. At 0.3, two unrelated bullets
# of an agent's notes file ("- 2026-11-29: re-narrating one scene ..." and "- 2026-12: make_narration.py read the wrong
# column ...", 0.40) were paired, the change judge called them "changed" and every line that shared a word got a note.
# On Factory Anything's real Brain (2026-11-30) the false pairs were 0.31-0.47; the real edits in the tests are 0.87-0.88,
# and a real correction an agent appended to its promo notes ("... is fine. (2026-11-30 correction: Piper is NOT
# deterministic ...)") is 0.59: the cut-off sits between.
PAIR_MIN = 0.55
MAX_PAIRS = 2000  # judged line pairs per saved version; the rest are listed as unjudged
MIN_WORDS = 3


def lines_of(texts):
    """Ordered unique text lines with at least MIN_WORDS words (chunk headings repeat, so keep the first)."""
    seen, out = set(), []
    for text in texts:
        for raw in text.splitlines():
            line = raw.strip()
            if len(line.split()) >= MIN_WORDS and line not in seen:
                seen.add(line)
                out.append(line)
    return out


def edits(old, new):
    """(old_line|None, new_line|None) for every line that differs between two versions."""
    out = []
    matcher = difflib.SequenceMatcher(None, old, new, autojunk=False)
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            continue
        left, right = old[i1:i2], new[j1:j2]
        used = set()
        for line in left:
            best, score = None, PAIR_MIN
            for j, candidate in enumerate(right):
                if j not in used:
                    ratio = difflib.SequenceMatcher(None, line, candidate, autojunk=False).ratio()
                    if ratio > score:
                        best, score = j, ratio
            if best is None:
                out.append((line, None))
            else:
                used.add(best)
                out.append((line, right[best]))
        out.extend((None, line) for j, line in enumerate(right) if j not in used)
    return out


def _version_number(version):
    return int(str(version).lstrip("v") or 0)


def record_version(data_dir, metadata, texts):
    """Store this version's lines; if an older version's lines are stored, judge the edits. Never raises."""
    from symbiknow.senses.runtime import enabled

    if not enabled("change"):
        return None  # turned off: write nothing (seed_from_index fills the baseline when it is turned on)
    try:
        return _record(data_dir, metadata, texts)
    except Exception:  # noqa: BLE001 - a derived change list must never fail indexing
        LOG.exception("change list for %s %s failed", metadata.get("document_id"), metadata.get("version"))
        return None


def _record(data_dir, metadata, texts):
    document_id, version = metadata["document_id"], str(metadata["version"])
    filename = metadata.get("filename", "")
    new = lines_of(texts)
    rows = store.save_lines(data_dir, document_id, version, filename, new)
    older = [(v, lines) for v, lines in rows if _version_number(v) < _version_number(version)]
    if not older or not senses.available("change"):
        return None
    previous, old = max(older, key=lambda item: _version_number(item[0]))
    found = edits(old, new)
    pairs = [(o, n) for o, n in found if o is not None and n is not None]
    judged = pairs[:MAX_PAIRS]
    logits = dict(zip(judged, senses.change_scores(judged, filename))) if judged else {}
    items = []
    for o, n in found:
        if o is None:
            items.append({"kind": "added", "new": n})
        elif n is None:
            items.append({"kind": "removed", "old": o})
        elif (o, n) in logits:
            logit = logits[(o, n)]
            items.append({"kind": "changed" if logit > 0 else "same_fact", "old": o, "new": n,
                          "score": round(logit, 3)})
        else:
            items.append({"kind": "unjudged", "old": o, "new": n})
    payload = {"document_id": document_id, "version": version, "previous": previous, "filename": filename,
               "counts": {k: sum(1 for i in items if i["kind"] == k)
                          for k in ("changed", "same_fact", "added", "removed", "unjudged")},
               "items": items}
    try:
        from symbiknow.senses import notes

        notes.follow(data_dir, document_id, version, old, new, found)
        payload["notes_created"] = notes.ripple(data_dir, payload)
    except Exception:  # noqa: BLE001 - notes are derived; the change list is still saved
        LOG.exception("notes for %s %s failed", document_id, version)
    store.save_changes(data_dir, payload)
    return payload


def changes(data_dir, document_id, version=None):
    """The change list recorded for one version (default: newest recorded), or None."""
    rows = store.change_payloads(data_dir, document_id)
    if version is not None:
        rows = [r for r in rows if r[0] == str(version)]
    if not rows:
        return None
    return max(rows, key=lambda r: _version_number(r[0]))[1]


def summary(data_dir, document_id):
    """{version: counts} for every recorded change list of a document (for the history view)."""
    return {v: payload["counts"] for v, payload in store.change_payloads(data_dir, document_id)}


def seed_from_index(data_dir):
    """Store the current lines of indexed documents that have none yet, so their next save gets a change list."""
    from symbiknow.search.index import active_text_chunks, document_statuses

    known = store.known_versions(data_dir)
    by_doc = {key: texts for key, texts in active_text_chunks(data_dir).items() if key not in known}
    if not by_doc:
        return 0
    ids, states = sorted({d for d, _ in by_doc}), {}
    for start in range(0, len(ids), 800):  # document_statuses reads a bounded shortlist of at most 800
        states.update(document_statuses(data_dir, ids[start:start + 800]))
    return store.seed_lines(data_dir, [
        (document_id, version, (states.get(document_id) or {}).get("filename", ""), lines_of(texts))
        for (document_id, version), texts in by_doc.items()])
