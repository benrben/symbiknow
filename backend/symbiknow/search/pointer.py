"""Optional Pointer re-sort of retrieved evidence (tinyjev's small cross-encoder). Off unless configured.

SYMBIKNOW_POINTER_MODEL   path to a sentence-transformers CrossEncoder folder; empty = off (default)
SYMBIKNOW_POINTER_DEVICE  auto (cuda, then mps, then cpu), or a torch device name
SYMBIKNOW_POINTER_MAX_TOKENS  tokens read per (question, passage) pair, default 640 (whole 512-token chunk)
SYMBIKNOW_POINTER_CAP     score only the first N passages in retrieval order, 0 = all (default)

Pointer only reorders: it never adds or drops a document or passage. Each match's evidence is sorted by Pointer
score, then documents are sorted by their best passage. Measured on Ben's 152 test questions against the real
index (tinyjev/train/pointer_chunks.py): right passage first 62.5% -> 82.2%, in the first six 77.6% -> 95.4%,
right document first 75.7% -> 88.8%; ~1.6 s per question for ~71 passages on Apple GPU (cap 24: 80.3% / 92.1%,
~0.7 s).
"""

import os
import threading
from functools import lru_cache

_LOCK = threading.Lock()


def configured():
    return bool(os.getenv("SYMBIKNOW_POINTER_MODEL", "").strip())


def _int_setting(name, default, minimum):
    raw = os.getenv(name, str(default))
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"{name} must be a whole number, got {raw!r}") from None
    if value < minimum:
        raise ValueError(f"{name} must be at least {minimum}, got {value}")
    return value


def _device():
    device = os.getenv("SYMBIKNOW_POINTER_DEVICE", "auto")
    if device != "auto":
        return device
    import torch

    if torch.cuda.is_available():
        return "cuda"
    return "mps" if torch.backends.mps.is_available() else "cpu"


@lru_cache(maxsize=2)
def _model(path, device, max_tokens):
    from sentence_transformers import CrossEncoder

    return CrossEncoder(path, device=device, max_length=max_tokens)


def scores(query, passages):
    """Raw Pointer scores (higher = better answers the query) for (filename, text) passages."""
    import torch

    path = os.environ["SYMBIKNOW_POINTER_MODEL"].strip()
    max_tokens = _int_setting("SYMBIKNOW_POINTER_MAX_TOKENS", 640, 16)
    with _LOCK:  # one model, one forward pass at a time
        model = _model(path, _device(), max_tokens)
        values = model.predict(
            [(query, f"title: {filename} | text: {text}") for filename, text in passages],
            batch_size=32,
            activation_fn=torch.nn.Identity(),
            show_progress_bar=False,
        )
    return [float(v) for v in values]


def resort(query, matches):
    """Return matches re-sorted by Pointer. Unscored passages (beyond the cap) keep retrieval order after the rest."""
    if not configured() or not matches:
        return matches
    from symbiknow.search.metrics import add, stage

    cap = _int_setting("SYMBIKNOW_POINTER_CAP", 0, 0)
    flat = [(m, e) for m in matches for e in m["evidence"]]
    scored = flat[:cap] if cap else flat
    with stage("pointer"):
        values = scores(query, [(m["filename"], e["text"]) for m, e in scored])
    add("pointer_passages", len(values))
    by_id = {id(e): s for (_, e), s in zip(scored, values)}
    unscored = float("-inf")
    out = []
    for position, match in enumerate(matches):
        evidence = sorted(
            enumerate(match["evidence"]),
            key=lambda item: (-by_id.get(id(item[1]), unscored), item[0]),
        )
        best = max((by_id[id(e)] for _, e in evidence if id(e) in by_id), default=None)
        retrieval = dict(match.get("retrieval", {}), pointer_score=best)
        out.append((position, {**match, "evidence": [e for _, e in evidence], "retrieval": retrieval}))
    out.sort(key=lambda item: (-(item[1]["retrieval"]["pointer_score"]
                                 if item[1]["retrieval"]["pointer_score"] is not None else unscored), item[0]))
    return [match for _, match in out]
