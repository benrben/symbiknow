"""Loading, checking and calling the three senses. See symbiknow.senses for the settings."""

import gc
import hashlib
import json
import os
import re
import sys
import threading
import time
from functools import lru_cache
from pathlib import Path

from symbiknow.core import native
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
# Loaded models, by (name, folder, device). SYMBIKNOW_SENSES_RESIDENT=pair keeps eyes+pointer (Ask-friendly default);
# behaviour); =one keeps a single sense: asking for another one first drops the current model, so the process holds
# one model's memory (about 0.4-0.8 GB on CPU) instead of three (about 1.4-2.4 GB). Same models, same precision, same
# scores: only when a model lives in memory changes. SYMBIKNOW_SENSES_IDLE_SECONDS drops every loaded model after that
# long without a call. Both read at call time; see symbiknow.senses.
_MODELS = {}
_MEMORY = {"loads": 0, "swaps": 0, "unloads": 0, "load_seconds": 0.0, "last_used": 0.0}
_MEMORY_LOCK = threading.Lock()
RESIDENT_MODES = ("all", "one", "pair")  # pair = eyes+pointer together (fast Ask); change alone
WORKER_MODES = ("auto", "inline", "process", "rust")
# With RESIDENT=one, a model that has work waiting keeps the slot, so indexing's stream of calls does not swap per call;
# after this many calls in a row while another sense waits, the oldest waiter gets its turn.
MAX_STREAK = 16
# Measured on the M5 Pro (2026-11-26): float16 halves GPU memory (models 1.41 -> 0.71 GB) and doubles Pointer speed
# (70 passages: 1.56 -> 0.73 s) with the same best passage on 12/12 questions, the same Eyes top passage on 152/152
# questions against the float32 index, and the same change decision on 400/400 pairs. Batches of 8 keep the GPU cache
# small (batch 32 grew it by 1 GB). SYMBIKNOW_SENSES_DTYPE=float32 restores full precision.
BATCH = 16  # child ORT Ask scores many short lines; 16 was faster than 8 with little peak cost on Linux
CACHE_SLACK = 512 * 1024 ** 2  # MPS keeps freed buffers; return them when they pass this


def batch_size():
    """How many Eyes passages (or the cross-encoder token budget multiplier) to run together."""
    raw = os.getenv("SYMBIKNOW_SENSES_BATCH", "").strip()
    if raw:
        value = int(raw)
        if value < 1:
            raise ValueError(f"SYMBIKNOW_SENSES_BATCH must be at least 1, got {value}")
        return value
    return BATCH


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


def _build(name, folder, device):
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


def resident():
    """"all" (every loaded sense stays), "one" (only the sense in use), or "pair" (eyes+pointer together; change alone)."""
    mode = os.getenv("SYMBIKNOW_SENSES_RESIDENT", "pair").strip().lower() or "pair"
    if mode not in RESIDENT_MODES:
        raise ValueError(f"SYMBIKNOW_SENSES_RESIDENT must be all, one or pair, got {mode!r}")
    return mode


def idle_seconds():
    raw = os.getenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "").strip()
    if not raw:
        return 0.0
    try:
        value = float(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_SENSES_IDLE_SECONDS must be a number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_SENSES_IDLE_SECONDS must be at least 0, got {value}")
    return value


def worker_mode():
    """Where the models run: "inline" (this process: torch, the path for GPU/MPS) or "rust" (a child process running the
    native ONNX worker, symbiknow-sense-worker, that exits to free Linux RAM). SYMBIKNOW_SENSES_WORKER accepts
    auto | inline | process | rust; process and rust are the same child (the Python torch child is gone). auto is a
    child when an idle timer is set, else inline. There is no silent fallback: a child that cannot start (binary or
    onnx/ files missing) raises an error that says what to export and build."""
    mode = os.getenv("SYMBIKNOW_SENSES_WORKER", "auto").strip().lower() or "auto"
    if mode not in WORKER_MODES:
        raise ValueError(f"SYMBIKNOW_SENSES_WORKER must be auto, inline, process or rust, got {mode!r}")
    if mode == "auto":
        return "rust" if idle_seconds() > 0 else "inline"
    return "inline" if mode == "inline" else "rust"


def uses_child_worker():
    return worker_mode() == "rust"


def rust_worker_binary():
    return native.find("symbiknow-sense-worker", env_var="SYMBIKNOW_SENSE_WORKER")


def rust_worker_available():
    """The native worker binary is found and the three exported ONNX models are in place."""
    return rust_worker_binary() is not None and all((root() / "onnx" / f"{name}.onnx").is_file() for name in NAMES)


def _trim_heap():
    """Hand freed heap pages back to the system (glibc keeps them otherwise; macOS returns them itself)."""
    if sys.platform.startswith("linux"):
        try:
            import ctypes

            ctypes.CDLL("libc.so.6").malloc_trim(0)
        except (OSError, AttributeError):
            pass


def _free_memory():
    """After model references are gone: collect them and give their memory back (caller is on the GPU thread on MPS)."""
    gc.collect()
    torch = sys.modules.get("torch")
    if torch is not None:
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        if _device() == "mps":
            _release_cache(force=True)
    _trim_heap()


def _drop(names=None, reason="unload"):
    """Forget the loaded models (all, or the named senses) and free their memory. Returns the senses dropped."""
    dropped = [key for key in list(_MODELS) if names is None or key[0] in names]
    for key in dropped:
        del _MODELS[key]
    if dropped:
        _free_memory()
        with _MEMORY_LOCK:
            _MEMORY["swaps" if reason == "swap" else "unloads"] += 1
    return [key[0] for key in dropped]


def _get(name):
    reason = unavailable_reason(name)
    if reason:
        raise RuntimeError(f"sense {name} is unavailable: {reason}")
    key = (name, str(root()), _device())
    model = _MODELS.get(key)
    if model is not None:
        return model
    mode = resident()
    if mode == "one" and _MODELS:
        _drop(reason="swap")  # one model at a time: the old one is gone before the new one is read
    elif mode == "pair" and _MODELS:
        # Ask needs eyes then pointer without reload; change replaces them.
        if name == "change":
            _drop(reason="swap")
        else:
            _drop(names=("change",), reason="swap")
    began = time.perf_counter()
    model = _MODELS[key] = _build(*key)
    with _MEMORY_LOCK:
        _MEMORY["loads"] += 1
        _MEMORY["load_seconds"] += time.perf_counter() - began
    return model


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


class _Turns:
    """One sense runs at a time (RESIDENT=one). The sense that holds the slot keeps it while its own calls are waiting
    (up to MAX_STREAK in a row); otherwise the call that has waited longest goes next."""

    def __init__(self):
        self.cond = threading.Condition()
        self.busy = False
        self.current = None
        self.streak = 0
        self.waiting = []  # [ticket, name] in arrival order
        self.tickets = 0

    def _may_go(self, ticket, name):
        if self.busy:
            return False
        if self.current is not None and self.streak < MAX_STREAK and any(w[1] == self.current for w in self.waiting):
            return name == self.current
        return self.waiting[0][0] == ticket

    def take(self, name, runs=True):
        """Wait for the turn. runs=False (an unload) takes the turn without making `name` the current sense."""
        with self.cond:
            self.tickets += 1
            entry = [self.tickets, name]
            self.waiting.append(entry)
            try:
                while not self._may_go(entry[0], name):
                    self.cond.wait()
            finally:
                self.waiting.remove(entry)
                self.cond.notify_all()
            if runs:
                self.streak = self.streak + 1 if name == self.current else 1
                self.current = name
            self.busy = True

    def give(self):
        with self.cond:
            self.busy = False
            self.cond.notify_all()

    def idle(self):
        """True when nothing runs and nothing waits (checked under the caller holding the turn)."""
        with self.cond:
            return not self.waiting


_TURNS = _Turns()
_IDLE = {"timer": None}


def _run_one_sense(name, call):
    """Run call(model) with the one-model rule: one turn at a time, on the GPU thread on MPS."""
    _TURNS.take(name)
    try:
        return _run(name, call)
    finally:
        _TURNS.give()


def _run(name, call):
    if _device() == "mps":
        def work():
            result = call(_get(name))  # loading a model onto MPS is GPU work too
            _release_cache()
            return result

        return on_gpu(work)
    return call(_get(name))


def _timed(name, count, call):
    start = time.perf_counter()
    try:
        if resident() == "one":
            result = _run_one_sense(name, call)
        elif _device() == "mps":
            result = _run(name, call)
        else:
            with _LOCKS[name]:
                result = _run(name, call)
    except BaseException:
        if _MODELS:  # a failed call may still have loaded a model: the idle clock must run for it too
            _MEMORY["last_used"] = time.monotonic()
            try:
                _arm_idle()
            except ValueError:
                pass  # a bad idle setting must not hide the real error
        raise
    record = _CALLS[name]
    record["calls"] += 1
    record["items"] += count
    record["seconds"] += time.perf_counter() - start
    _MEMORY["last_used"] = time.monotonic()
    _arm_idle()
    return result


def _arm_idle(wait=None):
    """Start the idle clock if it is not running: SYMBIKNOW_SENSES_IDLE_SECONDS after the last call, every loaded model
    is dropped. One timer at a time; when it fires early (a call came in since) it runs again for the rest."""
    wait = idle_seconds() if wait is None else wait
    with _MEMORY_LOCK:
        if wait <= 0 or _IDLE["timer"] is not None:
            return
        timer = _IDLE["timer"] = threading.Timer(wait, _idle_tick)
        timer.daemon = True
        timer.start()


def _idle_tick():
    with _MEMORY_LOCK:
        _IDLE["timer"] = None
    wait = idle_seconds()
    if wait <= 0:
        return
    remaining = wait - (time.monotonic() - _MEMORY["last_used"])
    try:
        if remaining > 0:
            _arm_idle(remaining)
        else:
            unload(only_if_idle=wait)
    except Exception:  # noqa: BLE001 - a timer thread must not die loudly; the next call starts the clock again
        pass


def _unload_process(names=None, only_if_idle=None):
    """Stop or ask the sense worker. Stopping the process is what returns Linux anonymous RAM to the OS."""
    from symbiknow.senses import process as sense_process

    with sense_process._LOCK:
        if only_if_idle is not None:
            if time.monotonic() - _MEMORY["last_used"] < only_if_idle:
                return []
            if not sense_process.alive():
                return []
        if names is None:
            if not sense_process.alive():
                return []
            sense_process.stop()
            with _MEMORY_LOCK:
                _MEMORY["unloads"] += 1
            return list(NAMES)
        if not sense_process.alive():
            return []
        dropped = sense_process.call("unload", names=list(names))
        # If the worker is empty after a partial unload, exit it so the base RAM goes too.
        try:
            remote = sense_process.call("stats")
            if not remote.get("memory", {}).get("loaded"):
                sense_process.stop()
        except Exception:  # noqa: BLE001
            sense_process.stop()
        with _MEMORY_LOCK:
            _MEMORY["unloads"] += 1
        return dropped


def unload(names=None, only_if_idle=None):
    """Drop loaded models and give their memory back: all senses, or those named. Returns the senses dropped.

    Waits for a call that is running. With only_if_idle=seconds it does nothing unless the last call ended at least that
    long ago and no call is waiting. With a child worker a full unload exits the child so Linux gets the RAM."""
    if uses_child_worker():
        return _unload_process(names, only_if_idle=only_if_idle)

    def work():
        if only_if_idle is not None and (time.monotonic() - _MEMORY["last_used"] < only_if_idle or not _TURNS.idle()):
            return []
        return _drop(names)

    if not _MODELS:
        return []
    if resident() == "one":
        _TURNS.take("unload", runs=False)
        try:
            return on_gpu(work) if _device() == "mps" else work()
        finally:
            _TURNS.give()
    held = [_LOCKS[n] for n in NAMES if names is None or n in names]
    for lock in held:
        lock.acquire()
    try:
        return on_gpu(work) if _device() == "mps" else work()
    finally:
        for lock in reversed(held):
            lock.release()


def _after_process_call(name, count, started):
    record = _CALLS[name]
    record["calls"] += 1
    record["items"] += count
    record["seconds"] += time.perf_counter() - started
    _MEMORY["last_used"] = time.monotonic()
    _arm_idle()


# A batch is sized by tokens, not by count: BATCH full-length inputs' worth. Ask's ~200 short lines (about 20 tokens
# each) then go in one or two passes instead of 25 batches of 8, at the same peak memory as 8 long passages
# (2026-11-27: line scoring 0.5-0.6 s of a 1.35 s Ask). Inputs are grouped shortest first, so padding stays small.
CHARS_PER_TOKEN = 3  # a safe over-count of tokens for English text and code
MAX_GROUP = 256


def _token_groups(name, pairs):
    """Index groups of pairs, shortest first, each within batch_size() * MAX_TOKENS[name] (estimated) tokens."""
    limit = MAX_TOKENS[name]
    budget = batch_size() * limit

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


def pointer_score_shift():
    """Added to raw Pointer scores so the answer cutoff can stay at 3.

    Ettin's scores sit near 10. The file is written beside that model and is absent for the old one.
    """
    path = root() / "pointer" / "score_shift.json"
    try:
        return float(json.loads(path.read_text())["shift"])
    except (OSError, ValueError, KeyError, TypeError):
        return 0.0


def _apply_pointer_shift(scores):
    shift = pointer_score_shift()
    if shift == 0.0:
        return scores
    return [float(score) + shift for score in scores]


def pointer_scores(query, passages):
    """Higher = the passage better answers the query. passages: (filename, text) pairs."""
    if uses_child_worker():
        from symbiknow.senses import process as sense_process

        started = time.perf_counter()
        try:
            result = sense_process.call(
                "pointer_scores", query=query, passages=[[f, t] for f, t in passages]
            )
        except BaseException:
            _MEMORY["last_used"] = time.monotonic()
            try:
                _arm_idle()
            except ValueError:
                pass
            raise
        _after_process_call("pointer", len(passages), started)
        return _apply_pointer_shift(result)
    words = _window_words()
    return _apply_pointer_shift(_cross(
        "pointer", [(query, passage_text(f, best_window(query, t, words))) for f, t in passages]))


def change_scores(pairs, filename=None):
    """Logit per (old, new) text pair of one document: > 0 means a detail changed (the old text is out of date).

    Both sides are shaped like training ("title: <file> | text: <headings + line>")."""
    if uses_child_worker():
        from symbiknow.senses import process as sense_process

        started = time.perf_counter()
        try:
            result = sense_process.call(
                "change_scores", pairs=[list(pair) for pair in pairs], filename=filename
            )
        except BaseException:
            _MEMORY["last_used"] = time.monotonic()
            try:
                _arm_idle()
            except ValueError:
                pass
            raise
        _after_process_call("change", len(pairs), started)
        return result
    return _cross("change", [(passage_text(filename, old), passage_text(filename, new)) for old, new in pairs])


def change_scores_between(pairs):
    """Like change_scores for passages of two documents: pairs of ((filename_a, text_a), (filename_b, text_b))."""
    if uses_child_worker():
        from symbiknow.senses import process as sense_process

        started = time.perf_counter()
        try:
            result = sense_process.call(
                "change_scores_between",
                pairs=[[[a[0], a[1]], [b[0], b[1]]] for a, b in pairs],
            )
        except BaseException:
            _MEMORY["last_used"] = time.monotonic()
            try:
                _arm_idle()
            except ValueError:
                pass
            raise
        _after_process_call("change", len(pairs), started)
        return result
    return _cross("change", [(passage_text(*a), passage_text(*b)) for a, b in pairs])


def encode_eyes(inputs):
    """Unit vectors for inputs already shaped "title: <file> | text: <text>" (a query uses title "none")."""
    if not inputs:
        return []
    if uses_child_worker():
        from symbiknow.senses import process as sense_process

        started = time.perf_counter()
        try:
            result = sense_process.call("encode_eyes", inputs=list(inputs))
        except BaseException:
            _MEMORY["last_used"] = time.monotonic()
            try:
                _arm_idle()
            except ValueError:
                pass
            raise
        _after_process_call("eyes", len(inputs), started)
        return result
    return _timed("eyes", len(inputs), lambda model: model.encode(
        list(inputs), batch_size=batch_size(), normalize_embeddings=True, convert_to_numpy=True,
        show_progress_bar=False))


def embed_query(query):
    return encode_eyes([passage_text(None, query)])[0]


def embed_passages(passages):
    """Unit vectors for (filename, text) passages."""
    return encode_eyes([passage_text(f, t) for f, t in passages])


def stats():
    mode = worker_mode()
    with _MEMORY_LOCK:
        memory = {"resident": resident(), "idle_seconds": idle_seconds(), "worker": mode,
                  "loaded": [key[0] for key in _MODELS],
                  "loads": _MEMORY["loads"], "swaps": _MEMORY["swaps"], "unloads": _MEMORY["unloads"],
                  "load_seconds": round(_MEMORY["load_seconds"], 3)}
    if uses_child_worker():
        from symbiknow.senses import process as sense_process

        memory["worker_process"] = sense_process.worker_stats()
        if sense_process.alive():
            try:
                remote = sense_process.call("stats")
                memory["loaded"] = remote.get("memory", {}).get("loaded", [])
                memory["loads"] = remote.get("memory", {}).get("loads", memory["loads"])
                memory["swaps"] = remote.get("memory", {}).get("swaps", memory["swaps"])
                memory["load_seconds"] = remote.get("memory", {}).get("load_seconds", memory["load_seconds"])
                # Prefer the child's per-sense call counters when the worker is up.
                child_calls = {name: remote.get(name, {}) for name in NAMES}
                return {name: {"available": available(name), "reason": unavailable_reason(name),
                               "calls": child_calls[name].get("calls", 0),
                               "items": child_calls[name].get("items", 0),
                               "seconds": child_calls[name].get("seconds", 0.0)}
                        for name in NAMES} | {"folder": str(root()),
                                              "device": os.getenv("SYMBIKNOW_SENSES_DEVICE", "auto"),
                                              "memory": memory}
            except Exception:  # noqa: BLE001 - stats must not fail the API if the worker just exited
                memory["loaded"] = []
        else:
            memory["loaded"] = []
    return {name: {"available": available(name), "reason": unavailable_reason(name), **_CALLS[name]}
            for name in NAMES} | {"folder": str(root()), "device": os.getenv("SYMBIKNOW_SENSES_DEVICE", "auto"),
                                  "memory": memory}
