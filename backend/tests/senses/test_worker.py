"""Sense worker child (the Rust binary's protocol; fake proc here): starts on first use, exits after idle, restarts after a crash. Fake models only."""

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
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "rust")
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


def test_worker_mode_auto_is_a_child_only_when_idle_is_set(monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_SENSES_WORKER", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    assert runtime.worker_mode() == "inline" and not runtime.uses_child_worker()
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "300")
    assert runtime.worker_mode() == "rust" and runtime.uses_child_worker()
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "inline")
    assert runtime.worker_mode() == "inline" and not runtime.uses_child_worker()


def test_auto_with_idle_never_falls_back_to_a_python_child(monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_SENSES_WORKER", raising=False)
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "300")
    monkeypatch.setattr(runtime, "rust_worker_available", lambda: False)
    assert runtime.worker_mode() == "rust" and runtime.uses_child_worker()


@pytest.mark.parametrize("mode,expected", [("inline", "inline"), ("process", "rust"), ("rust", "rust")])
def test_explicit_modes_and_batch_size(monkeypatch, mode, expected):
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", mode)
    monkeypatch.delenv("SYMBIKNOW_SENSES_BATCH", raising=False)
    child = expected == "rust"
    assert runtime.worker_mode() == expected and runtime.uses_child_worker() is child
    assert runtime.batch_size() == runtime.BATCH


def test_rust_worker_available_needs_binary_and_onnx_files(monkeypatch, tmp_path):
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))
    monkeypatch.setattr(runtime.native, "find", lambda name, env_var=None: None)
    assert not runtime.rust_worker_available()
    seen = {}

    def find(name, env_var=None):
        seen.update(name=name, env_var=env_var)
        return "/bin/fake-worker"

    monkeypatch.setattr(runtime.native, "find", find)
    assert not runtime.rust_worker_available()  # no onnx files yet
    assert seen == {"name": "symbiknow-sense-worker", "env_var": "SYMBIKNOW_SENSE_WORKER"}
    (tmp_path / "onnx").mkdir()
    for name in ("eyes", "pointer"):
        (tmp_path / "onnx" / f"{name}.onnx").write_bytes(b"x")
    assert not runtime.rust_worker_available()
    (tmp_path / "onnx" / "change.onnx").write_bytes(b"x")
    assert runtime.rust_worker_available()


def test_child_command_is_the_rust_binary(monkeypatch, tmp_path):
    onnx = tmp_path / "onnx"
    onnx.mkdir()
    for name in runtime.NAMES:
        (onnx / f"{name}.onnx").write_bytes(b"x")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "300")
    monkeypatch.setenv("SYMBIKNOW_SENSES_BATCH", "4")
    monkeypatch.setattr(runtime, "rust_worker_binary", lambda: "/bin/fake-worker")
    for setting in ("auto", "process", "rust"):
        monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", setting)
        assert sense_process._mode() == "rust" and sense_process._command("rust") == ["/bin/fake-worker"]
        assert sense_process._command() == ["/bin/fake-worker"]  # never [sys.executable, "-m", ...]
    env = sense_process._child_env("rust")
    assert env["SYMBIKNOW_SENSES_IDLE_SECONDS"] == "0" and env["SYMBIKNOW_SENSES_BATCH"] == "4"
    assert env["SYMBIKNOW_SENSES_WORKER"] == "rust"


def test_missing_binary_or_onnx_raises_a_clear_error(monkeypatch, tmp_path):
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))
    monkeypatch.setattr(runtime, "rust_worker_binary", lambda: None)
    with pytest.raises(sense_process.WorkerUnavailable) as raised:
        sense_process._command()
    message = str(raised.value)
    assert "symbiknow-sense-worker" in message and "build_native.sh sense-worker" in message
    assert "export_senses_onnx.py" in message and "eyes.onnx" in message
    monkeypatch.setattr(runtime, "rust_worker_binary", lambda: "/bin/fake-worker")
    with pytest.raises(RuntimeError, match="export_senses_onnx.py"):
        sense_process._command()


def test_call_surfaces_the_missing_worker_error_without_a_retry_wrapper(monkeypatch, tmp_path):
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "rust")
    monkeypatch.setattr(runtime, "rust_worker_binary", lambda: None)
    sense_process.stop()
    with pytest.raises(sense_process.WorkerUnavailable, match="build_native.sh sense-worker"):
        sense_process.call("stats")


def test_the_python_child_module_is_gone():
    import importlib.util

    assert importlib.util.find_spec("symbiknow.senses.worker") is None


def test_worker_stats_reports_rust_for_every_child_setting(monkeypatch):
    for setting in ("rust", "process", "auto"):
        monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", setting)
        assert sense_process.worker_stats()["mode"] == "rust"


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
    assert runtime.worker_mode() == "inline" and runtime.resident() == "pair" and runtime.idle_seconds() == 0.0


@pytest.mark.parametrize("value", ["thread", "child", "onnx"])
def test_bad_worker_setting(monkeypatch, value):
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", value)
    with pytest.raises(ValueError, match="SYMBIKNOW_SENSES_WORKER"):
        runtime.worker_mode()
