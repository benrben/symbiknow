"""On the Apple GPU two models must never run at once: a search's Pointer pass meeting an upload's Eyes pass aborted
the server under load (Metal: failed assertion _status < MTLCommandBufferStatusCommitted)."""
import threading
import time

from symbiknow.senses import runtime


def _overlaps(monkeypatch, device):
    monkeypatch.setattr(runtime, "_device", lambda: device)
    monkeypatch.setattr(runtime, "_get", lambda name: name)
    running, seen, guard = set(), [], threading.Lock()

    def forward(name):
        with guard:
            running.add(name)
            seen.append(len(running))
        time.sleep(0.05)
        with guard:
            running.discard(name)

    threads = [threading.Thread(target=runtime._timed, args=(name, 1, forward)) for name in ("pointer", "eyes", "change")]
    [t.start() for t in threads]
    [t.join() for t in threads]
    return max(seen)


def test_on_mps_all_senses_share_one_lock(monkeypatch):
    assert _overlaps(monkeypatch, "mps") == 1


def test_on_cpu_different_senses_may_run_together(monkeypatch):
    assert _overlaps(monkeypatch, "cpu") > 1
