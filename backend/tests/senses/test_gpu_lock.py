"""Apple GPU (MPS) is not thread-safe. Under load the server aborted when two models ran at once, and again when MPS
objects made on one thread (the warm-up thread, which exits) were freed on another. Every MPS call now runs on one
long-lived GPU thread."""
import threading
import time

from symbiknow.embeddings import runtime as embeddings
from symbiknow.senses import runtime


def _run_three(monkeypatch, device):
    monkeypatch.setattr(runtime, "_device", lambda: device)
    monkeypatch.setattr(runtime, "_get", lambda name: name)
    monkeypatch.setattr(runtime, "_release_cache", lambda force=False: None)
    running, seen, threads_used, guard = set(), [], set(), threading.Lock()

    def forward(name):
        with guard:
            running.add(name)
            seen.append(len(running))
            threads_used.add(threading.current_thread().name)
        time.sleep(0.05)
        with guard:
            running.discard(name)

    callers = [threading.Thread(target=runtime._timed, args=(name, 1, forward)) for name in ("pointer", "eyes", "change")]
    [t.start() for t in callers]
    [t.join() for t in callers]
    return max(seen), threads_used


def test_on_mps_every_model_runs_on_the_one_gpu_thread(monkeypatch):
    overlap, threads_used = _run_three(monkeypatch, "mps")
    assert overlap == 1 and len(threads_used) == 1 and next(iter(threads_used)).startswith("symbiknow-gpu")


def test_on_cpu_different_models_may_run_together(monkeypatch):
    overlap, threads_used = _run_three(monkeypatch, "cpu")
    assert overlap > 1 and not any(name.startswith("symbiknow-gpu") for name in threads_used)


def test_releasing_the_cache_from_another_thread_runs_it_on_the_gpu_thread(monkeypatch):
    monkeypatch.setattr(runtime, "_device", lambda: "mps")
    where = []
    monkeypatch.setattr(runtime, "_release_cache", lambda force=False: where.append(threading.current_thread().name))
    timer = threading.Thread(target=embeddings.EyesRuntime.clear, args=(object.__new__(embeddings.EyesRuntime),))
    timer.start()
    timer.join()
    assert len(where) == 1 and where[0].startswith("symbiknow-gpu")


def test_gpu_thread_passes_errors_back(monkeypatch):
    def boom():
        raise RuntimeError("bad batch")

    try:
        runtime.on_gpu(boom)
    except RuntimeError as error:
        assert "bad batch" in str(error)
    else:
        raise AssertionError("the error was swallowed")
