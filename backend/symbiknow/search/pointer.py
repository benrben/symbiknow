"""Pointer re-sort of retrieved evidence (sense "pointer", on by default; see symbiknow.senses).

SYMBIKNOW_POINTER_CAP  score only the first N passages in retrieval order, 0 = all (default)

Pointer only reorders: it never adds or drops a document or passage. Each match's evidence is sorted by Pointer
score, then documents are sorted by their best passage. Measured on Ben's 152 test questions against the real
index (tinyjev/train/pointer_chunks.py): right passage first 62.5% -> 82.2%, in the first six 77.6% -> 95.4%,
right document first 75.7% -> 88.8%; ~1.6 s per question for ~71 passages on Apple GPU (cap 24: 80.3% / 92.1%,
~0.7 s). When the sense is unavailable the retrieval order is kept and stats() says why.
"""

import os

from symbiknow import senses


def _cap():
    raw = os.getenv("SYMBIKNOW_POINTER_CAP", "0")
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_CAP must be a whole number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_POINTER_CAP must be at least 0, got {value}")
    return value


def resort(query, matches):
    """Return matches re-sorted by Pointer. Unscored passages (beyond the cap) keep retrieval order after the rest."""
    if not matches or not senses.available("pointer"):
        return matches
    from symbiknow.search.metrics import add, stage

    cap = _cap()
    flat = [(m, e) for m in matches for e in m["evidence"]]
    scored = flat[:cap] if cap else flat
    with stage("pointer"):
        values = senses.pointer_scores(query, [(m["filename"], e["text"]) for m, e in scored])
    add("pointer_passages", len(values))
    by_id = {id(e): s for (_, e), s in zip(scored, values)}
    last = float("-inf")
    out = []
    for position, match in enumerate(matches):
        evidence = sorted(enumerate(match["evidence"]), key=lambda item: (-by_id.get(id(item[1]), last), item[0]))
        best = max((by_id[id(e)] for _, e in evidence if id(e) in by_id), default=None)
        retrieval = dict(match.get("retrieval", {}), pointer_score=best)
        out.append((position, {**match, "evidence": [e for _, e in evidence], "retrieval": retrieval}))
    out.sort(key=lambda item: (-(item[1]["retrieval"]["pointer_score"]
                                 if item[1]["retrieval"]["pointer_score"] is not None else last), item[0]))
    return [match for _, match in out]
