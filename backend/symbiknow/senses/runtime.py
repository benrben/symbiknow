"""Loading, checking and calling the three senses. See symbiknow.senses for the settings."""

import hashlib
import json
import os
import threading
import time
from functools import lru_cache
from pathlib import Path

from symbiknow.core.paths import REPO_ROOT

NAMES = ("eyes", "pointer", "change")
MAX_TOKENS = {"eyes": 640, "pointer": 640, "change": 256}
LFS_POINTER = b"version https://git-lfs.github.com/spec/v1"
_LOCKS = {name: threading.Lock() for name in NAMES}
# Apple GPU (MPS): every model shares one Metal command queue, so two threads running any two models at once abort the
# process ("failed assertion _status < MTLCommandBufferStatusCommitted"). Seen under load: a search's Pointer pass
# met an upload's Eyes/change pass. On MPS all senses take this one lock; elsewhere each model has its own.
_GPU_LOCK = threading.Lock()
_CALLS = {name: {"calls": 0, "items": 0, "seconds": 0.0} for name in NAMES}


def root():
    return Path(os.getenv("SYMBIKNOW_SENSES_DIR") or REPO_ROOT / "models" / "senses")


def enabled(name):
    if os.getenv("SYMBIKNOW_SENSES", "1") == "0":
        return False
    off = {part.strip() for part in os.getenv("SYMBIKNOW_SENSES_OFF", "").split(",")}
    return name not in off


@lru_cache(maxsize=8)
def _check(folder, name):
    """None when every file matches manifest.json, else the reason the sense cannot be used."""
    base = Path(folder)
    try:
        manifest = json.loads((base / "manifest.json").read_text())[name]
    except (OSError, ValueError, KeyError):
        return f"no manifest entry for {name} in {base / 'manifest.json'}"
    for relative, expected in manifest.items():
        path = base / name / relative
        try:
            with path.open("rb") as f:
                if f.read(len(LFS_POINTER)) == LFS_POINTER:
                    return f"{path} is a Git LFS pointer; run: git lfs pull"
                f.seek(0)
                digest = hashlib.file_digest(f, "sha256").hexdigest()
        except OSError:
            return f"missing file {path}"
        if digest != expected:
            return f"{path} does not match manifest.json"
    return None


def unavailable_reason(name):
    if not enabled(name):
        return "turned off by settings"
    return _check(str(root()), name)


def available(name):
    return unavailable_reason(name) is None


def _device():
    device = os.getenv("SYMBIKNOW_SENSES_DEVICE", "auto")
    if device != "auto":
        return device
    import torch

    if torch.cuda.is_available():
        return "cuda"
    return "mps" if torch.backends.mps.is_available() else "cpu"


@lru_cache(maxsize=6)
def _model(name, folder, device):
    import torch

    path = str(Path(folder) / name)
    kwargs = {"dtype": torch.float32}
    if name == "eyes":
        from sentence_transformers import SentenceTransformer

        # UltraBERT's modelling code ships inside models/senses/eyes (checked against the manifest above).
        model = SentenceTransformer(path, device=device, trust_remote_code=True, model_kwargs=kwargs)
        model.max_seq_length = MAX_TOKENS[name]
        return model
    from sentence_transformers import CrossEncoder

    return CrossEncoder(path, device=device, max_length=MAX_TOKENS[name], model_kwargs=kwargs)


def _get(name):
    reason = unavailable_reason(name)
    if reason:
        raise RuntimeError(f"sense {name} is unavailable: {reason}")
    return _model(name, str(root()), _device())


def _timed(name, count, call):
    start = time.perf_counter()
    with _GPU_LOCK if _device() == "mps" else _LOCKS[name]:  # loading a model onto MPS is GPU work too
        result = call(_get(name))
    record = _CALLS[name]
    record["calls"] += 1
    record["items"] += count
    record["seconds"] += time.perf_counter() - start
    return result


def _cross(name, pairs):
    import torch

    if not pairs:
        return []
    values = _timed(name, len(pairs), lambda model: model.predict(
        pairs, batch_size=32, activation_fn=torch.nn.Identity(), show_progress_bar=False))
    return [float(v) for v in values]


def passage_text(filename, text):
    return f"title: {filename or 'none'} | text: {text}"


def pointer_scores(query, passages):
    """Higher = the passage better answers the query. passages: (filename, text) pairs."""
    return _cross("pointer", [(query, passage_text(f, t)) for f, t in passages])


def change_scores(pairs, filename=None):
    """Logit per (old, new) text pair of one document: > 0 means a detail changed (the old text is out of date).

    Both sides are shaped like training ("title: <file> | text: <headings + line>")."""
    return _cross("change", [(passage_text(filename, old), passage_text(filename, new)) for old, new in pairs])


def change_scores_between(pairs):
    """Like change_scores for passages of two documents: pairs of ((filename_a, text_a), (filename_b, text_b))."""
    return _cross("change", [(passage_text(*a), passage_text(*b)) for a, b in pairs])


def encode_eyes(inputs):
    """Unit vectors for inputs already shaped "title: <file> | text: <text>" (a query uses title "none")."""
    if not inputs:
        return []
    return _timed("eyes", len(inputs), lambda model: model.encode(
        list(inputs), batch_size=16, normalize_embeddings=True, convert_to_numpy=True, show_progress_bar=False))


def embed_query(query):
    return encode_eyes([passage_text(None, query)])[0]


def embed_passages(passages):
    """Unit vectors for (filename, text) passages."""
    return encode_eyes([passage_text(f, t) for f, t in passages])


def stats():
    return {name: {"available": available(name), "reason": unavailable_reason(name), **_CALLS[name]}
            for name in NAMES} | {"folder": str(root()), "device": os.getenv("SYMBIKNOW_SENSES_DEVICE", "auto")}
