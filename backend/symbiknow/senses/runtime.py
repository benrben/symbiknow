"""Loading, checking and calling the three senses. See symbiknow.senses for the settings."""

import hashlib
import json
import os
import re
import threading
import time
from functools import lru_cache
from pathlib import Path

from symbiknow.core.paths import REPO_ROOT

NAMES = ("eyes", "pointer", "change")
MAX_TOKENS = {"eyes": 640, "pointer": 640, "change": 256}
LFS_POINTER = b"version https://git-lfs.github.com/spec/v1"
_LOCKS = {name: threading.Lock() for name in NAMES}
# Apple GPU (MPS) is not thread-safe. The stress test (2026-11-26) aborted the server twice: two models running at
# once ("failed assertion _status < MTLCommandBufferStatusCommitted"), then, with a shared lock, MPS objects made on
# one thread and freed on another ("Cannot form weak reference to instance of class MPSGraph"): models were loaded on
# the warm-up thread, which exits, and job threads come and go. So on MPS every GPU call - load, forward pass, cache
# release, memory stats - runs on one long-lived thread. Other devices keep a lock per model.
_GPU_THREAD = "symbiknow-gpu"
_GPU = None
_GPU_START = threading.Lock()
_CALLS = {name: {"calls": 0, "items": 0, "seconds": 0.0} for name in NAMES}
# Measured on the M5 Pro (2026-11-26): float16 halves GPU memory (models 1.41 -> 0.71 GB) and doubles Pointer speed
# (70 passages: 1.56 -> 0.73 s) with the same best passage on 12/12 questions, the same Eyes top passage on 152/152
# questions against the float32 index, and the same change decision on 400/400 pairs. Batches of 8 keep the GPU cache
# small (batch 32 grew it by 1 GB). SYMBIKNOW_SENSES_DTYPE=float32 restores full precision.
BATCH = 8
CACHE_SLACK = 512 * 1024 ** 2  # MPS keeps freed buffers; return them when they pass this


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
    kwargs = {"dtype": getattr(torch, _dtype(device))}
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


def _dtype(device):
    chosen = os.getenv("SYMBIKNOW_SENSES_DTYPE") or ("float32" if device == "cpu" else "float16")
    if chosen not in ("float32", "float16"):
        raise ValueError(f"SYMBIKNOW_SENSES_DTYPE must be float32 or float16, got {chosen!r}")
    return chosen


def on_gpu(work):
    """Run work() on the one GPU thread and return its result (its exception is raised here)."""
    global _GPU
    if threading.current_thread().name.startswith(_GPU_THREAD):
        return work()
    with _GPU_START:
        if _GPU is None:
            from concurrent.futures import ThreadPoolExecutor

            _GPU = ThreadPoolExecutor(max_workers=1, thread_name_prefix=_GPU_THREAD)
    return _GPU.submit(work).result()


def _release_cache(force=False):
    import torch

    if force or torch.mps.driver_allocated_memory() - torch.mps.current_allocated_memory() > CACHE_SLACK:
        torch.mps.empty_cache()


def release_gpu_cache():
    """Return cached MPS buffers, on the GPU thread (never from another thread while a model runs)."""
    if _device() == "mps":
        on_gpu(lambda: _release_cache(force=True))


def _timed(name, count, call):
    start = time.perf_counter()
    if _device() == "mps":
        def work():
            result = call(_get(name))  # loading a model onto MPS is GPU work too
            _release_cache()
            return result

        result = on_gpu(work)
    else:
        with _LOCKS[name]:
            result = call(_get(name))
    record = _CALLS[name]
    record["calls"] += 1
    record["items"] += count
    record["seconds"] += time.perf_counter() - start
    return result


# A batch is sized by tokens, not by count: BATCH full-length inputs' worth. Ask's ~200 short lines (about 20 tokens
# each) then go in one or two passes instead of 25 batches of 8, at the same peak memory as 8 long passages
# (2026-11-27: line scoring 0.5-0.6 s of a 1.35 s Ask). Inputs are grouped shortest first, so padding stays small.
CHARS_PER_TOKEN = 3  # a safe over-count of tokens for English text and code
MAX_GROUP = 256


def _token_groups(name, pairs):
    """Index groups of pairs, shortest first, each within BATCH * MAX_TOKENS[name] (estimated) tokens."""
    limit = MAX_TOKENS[name]
    budget = BATCH * limit

    def tokens(i):
        return min(limit, sum(len(part) for part in pairs[i]) // CHARS_PER_TOKEN + 8)

    groups, current = [], []
    for i in sorted(range(len(pairs)), key=tokens):
        # Sorted ascending, so this pair is the longest of the group so far.
        if current and (tokens(i) * (len(current) + 1) > budget or len(current) == MAX_GROUP):
            groups.append(current)
            current = []
        current.append(i)
    if current:
        groups.append(current)
    return groups


def _cross(name, pairs):
    import torch

    if not pairs:
        return []

    def run(model):
        values = [0.0] * len(pairs)
        for group in _token_groups(name, pairs):
            scores = model.predict([pairs[i] for i in group], batch_size=len(group),
                                   activation_fn=torch.nn.Identity(), show_progress_bar=False)
            for i, value in zip(group, scores):
                values[i] = float(value)
        return values

    return _timed(name, len(pairs), run)


def passage_text(filename, text):
    return f"title: {filename or 'none'} | text: {text}"


# Pointer reads the stretch of each passage that shares the most words with the question. Its cost is the text it
# reads, not the model's size: an Ask feeds it about 40,000 tokens, and the GPU reads about 35,000 a second
# (2026-11-27; on CPU, 20 passages x ~400 tokens = 2.4 trillion operations at 96% of the M5's float32 peak).
# 128 words on CPU, Ben's 152 questions + 90 tricks: search 1.70 -> 1.18 s, Ask 5.0 -> 3.8 s; Ask right passage
# 124 -> 125, tricks refused 72 -> 71, search right file first 143 -> 142 (96 words: 134; 64 words: 135). On the GPU,
# 156 checked agent questions with line scoring: confirmed right 82 -> 84 of 128, traps refused 21 -> 21 of 28,
# Pointer 1.65 -> 1.37 s a question. SYMBIKNOW_POINTER_WINDOW_WORDS sets another size, 0 = whole passages.
WINDOW_WORDS = 128
_QUERY_WORD = re.compile(r"[a-z0-9]+")
_COMMON = frozenset("the and for are was were what which when where who how does did with from that this into "
                    "your you our has have not can".split())


def _window_words():
    raw = os.getenv("SYMBIKNOW_POINTER_WINDOW_WORDS", "")
    if not raw.strip():
        return WINDOW_WORDS
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_WINDOW_WORDS must be a whole number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_POINTER_WINDOW_WORDS must be at least 0, got {value}")
    return value


def best_window(query, text, words):
    """The `words`-word stretch of text (half-overlapping steps) holding the most distinct question words."""
    tokens = text.split()
    if words <= 0 or len(tokens) <= words:
        return text
    wanted = {w for w in _QUERY_WORD.findall(query.lower()) if len(w) > 2 and w not in _COMMON}
    step = max(1, words // 2)
    best, best_found = 0, -1
    for start in range(0, len(tokens) - words + step, step):
        found = len(wanted & set(_QUERY_WORD.findall(" ".join(tokens[start:start + words]).lower())))
        if found > best_found:
            best, best_found = start, found
    return " ".join(tokens[best:best + words])


def pointer_scores(query, passages):
    """Higher = the passage better answers the query. passages: (filename, text) pairs."""
    words = _window_words()
    return _cross("pointer", [(query, passage_text(f, best_window(query, t, words))) for f, t in passages])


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
        list(inputs), batch_size=BATCH, normalize_embeddings=True, convert_to_numpy=True, show_progress_bar=False))


def embed_query(query):
    return encode_eyes([passage_text(None, query)])[0]


def embed_passages(passages):
    """Unit vectors for (filename, text) passages."""
    return encode_eyes([passage_text(f, t) for f, t in passages])


def stats():
    return {name: {"available": available(name), "reason": unavailable_reason(name), **_CALLS[name]}
            for name in NAMES} | {"folder": str(root()), "device": os.getenv("SYMBIKNOW_SENSES_DEVICE", "auto")}
