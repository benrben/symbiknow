"""Sense worker process: starts on first use, exits after idle, restarts after a crash. Fake models only."""

from __future__ import annotations

import threading
import time

import numpy as np
import pytest

from symbiknow.senses import process as sense_process
from symbiknow.senses import runtime
from symbiknow.senses.worker_io import pack_f32, unpack_f32, write_message


@pytest.fixture
def worker_env(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "process")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_RESIDENT", raising=False)
    # Stub the real child with a tiny fake worker that speaks the same protocol.
    replies = {"n": 0}

    class FakeProc:
        def __init__(self):
            self.pid = 4242
            self.stdin = _Pipe()
            self.stdout = _Pipe()
            self.stderr = _Pipe()
            self._alive = True
            self._thread = threading.Thread(target=self._serve, daemon=True)
            self._thread.start()

        def poll(self):
            return None if self._alive else 0

        def wait(self, timeout=None):
            self._alive = False
            return 0

        def kill(self):
            self._alive = False

        def _serve(self):
            from symbiknow.senses.worker_io import read_message

            write_message(self.stdout, {"op": "ready", "pid": self.pid})
            while self._alive:
                message = read_message(self.stdin)
                if message is None:
                    break
                op = message.get("op")
                request_id = message.get("id")
                if op == "shutdown":
                    write_message(self.stdout, {"id": request_id, "ok": True, "result": "bye"})
                    self._alive = False
                    break
                if op == "encode_eyes":
                    vectors = np.ones((len(message["inputs"]), 3), dtype=np.float32)
                    write_message(self.stdout, {"id": request_id, "ok": True, "result": pack_f32(vectors)})
                elif op == "pointer_scores":
                    write_message(
                        self.stdout,
                        {"id": request_id, "ok": True, "result": [0.5] * len(message["passages"])},
                    )
                elif op == "stats":
                    write_message(
                        self.stdout,
                        {
                            "id": request_id,
                            "ok": True,
                            "result": {
                                "memory": {"loaded": ["eyes"], "loads": 1, "swaps": 0, "load_seconds": 0.0},
                                "eyes": {"calls": 1, "items": 1, "seconds": 0.01},
                                "pointer": {"calls": 0, "items": 0, "seconds": 0.0},
                                "change": {"calls": 0, "items": 0, "seconds": 0.0},
                            },
                        },
                    )
                elif op == "unload":
                    write_message(self.stdout, {"id": request_id, "ok": True, "result": ["eyes"]})
                else:
                    write_message(self.stdout, {"id": request_id, "ok": False, "error": f"bad op {op}"})

    class _Pipe:
        def __init__(self):
            self._buf = bytearray()
            self._cond = threading.Condition()
            self._closed = False

        def write(self, data):
            with self._cond:
                self._buf.extend(data)
                self._cond.notify_all()

        def flush(self):
            return None

        def read(self, n):
            with self._cond:
                while len(self._buf) < n and not self._closed:
                    self._cond.wait(0.05)
                if len(self._buf) < n:
                    chunk = bytes(self._buf)
                    self._buf.clear()
                    return chunk
                chunk = bytes(self._buf[:n])
                del self._buf[:n]
                return chunk

        def close(self):
            with self._cond:
                self._closed = True
                self._cond.notify_all()

    def start_locked():
        from symbiknow.senses.worker_io import read_message

        if sense_process.alive():
            return
        proc = FakeProc()
        ready = read_message(proc.stdout)
        assert ready and ready.get("op") == "ready"
        sense_process._STATE["proc"] = proc
        sense_process._STATE["loads"] += 1
        replies["n"] += 1

    sense_process.stop()
    sense_process._STATE["loads"] = 0
    sense_process._STATE["restarts"] = 0
    sense_process._STATE["next_id"] = 1
    monkeypatch.setattr(sense_process, "_start_locked", start_locked)
    yield replies
    sense_process.stop()
    if runtime._IDLE["timer"] is not None:
        runtime._IDLE["timer"].cancel()
        runtime._IDLE["timer"] = None


def test_worker_mode_auto_uses_process_only_when_idle_is_set(monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_SENSES_WORKER", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    assert runtime.worker_mode() == "inline"
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "300")
    assert runtime.worker_mode() == "process"
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "inline")
    assert runtime.worker_mode() == "inline"


def test_pack_roundtrip():
    original = np.arange(12, dtype=np.float32).reshape(3, 4)
    again = unpack_f32(pack_f32(original))
    assert again.shape == original.shape and np.allclose(again, original)


def test_worker_starts_on_first_use_and_stops_on_unload(worker_env):
    assert not sense_process.alive()
    vectors = runtime.encode_eyes(["title: none | text: hello"])
    assert sense_process.alive() and vectors.shape == (1, 3)
    assert sense_process.worker_stats()["starts"] == 1
    dropped = runtime.unload()
    assert dropped == list(runtime.NAMES) and not sense_process.alive()


def test_worker_exits_after_idle(worker_env, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "0.15")
    runtime.encode_eyes(["title: none | text: hello"])
    assert sense_process.alive()
    deadline = time.monotonic() + 5
    while sense_process.alive() and time.monotonic() < deadline:
        time.sleep(0.05)
    assert not sense_process.alive()


def test_crashed_worker_is_restarted(worker_env):
    runtime.encode_eyes(["title: none | text: a"])
    assert sense_process.worker_stats()["starts"] == 1
    # Simulate a crash: leave a dead process handle.
    sense_process._STATE["proc"]._alive = False
    sense_process._STATE["proc"] = None
    runtime.encode_eyes(["title: none | text: b"])
    stats = sense_process.worker_stats()
    assert stats["starts"] == 2 and stats["restarts"] >= 1 and sense_process.alive()
    sense_process.stop()


def test_defaults_still_inline_without_idle(monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_SENSES_WORKER", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    assert runtime.worker_mode() == "inline" and runtime.resident() == "all" and runtime.idle_seconds() == 0.0


@pytest.mark.parametrize("value", ["thread", "child"])
def test_bad_worker_setting(monkeypatch, value):
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", value)
    with pytest.raises(ValueError, match="SYMBIKNOW_SENSES_WORKER"):
        runtime.worker_mode()
