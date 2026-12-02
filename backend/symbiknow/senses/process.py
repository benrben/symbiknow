"""Parent-side sense worker: a child process (the native ONNX Rust binary, symbiknow-sense-worker) that owns the models
and can exit to free Linux RAM. Speaks the length-prefixed protocol in worker_io. There is no Python torch child."""

from __future__ import annotations

import os
import subprocess
import threading
from pathlib import Path
from typing import Any

from symbiknow.senses.worker_io import read_message, unpack_f32, write_message

_LOCK = threading.RLock()
_STATE: dict[str, Any] = {
    "proc": None,
    "log": None,
    "log_path": None,
    "next_id": 1,
    "loads": 0,  # times the worker was started
    "restarts": 0,
    "last_used": 0.0,
    "mode": None,  # always "rust" once started
}

MODE = "rust"


class WorkerUnavailable(RuntimeError):
    """The native worker binary or the exported ONNX models are missing: retrying cannot help."""


def _mode() -> str:
    return MODE


def _command(mode: str = MODE) -> list[str]:
    """The child's argv: the native worker binary. Raises a clear error when the binary or ONNX files are missing."""
    from symbiknow.senses import runtime

    binary = runtime.rust_worker_binary()
    onnx = runtime.root() / "onnx"
    missing = [f"{name}.onnx" for name in runtime.NAMES if not (onnx / f"{name}.onnx").is_file()]
    problems = []
    if binary is None:
        problems.append("the symbiknow-sense-worker binary was not found "
                        "(build it: scripts/brain/build_native.sh sense-worker; or set SYMBIKNOW_SENSE_WORKER to its path)")
    if missing:
        problems.append(f"missing ONNX models in {onnx}: {', '.join(missing)} "
                        "(export them: uv run python scripts/brain/export_senses_onnx.py)")
    if problems:
        raise WorkerUnavailable("The sense worker child needs the native ONNX worker, but " + "; and ".join(problems)
                                + ". Or set SYMBIKNOW_SENSES_WORKER=inline to run the models in this process.")
    return [binary]


def _child_env(mode: str = MODE) -> dict[str, str]:
    env = os.environ.copy()
    # The native worker reads only these; the parent still owns the idle clock and exits the child to free RAM.
    env["SYMBIKNOW_SENSES_WORKER"] = MODE
    env["SYMBIKNOW_SENSES_IDLE_SECONDS"] = "0"
    return env


def alive() -> bool:
    proc = _STATE["proc"]
    return proc is not None and proc.poll() is None


def stop() -> None:
    """Exit the worker so the OS gets its memory back (the whole point on Linux)."""
    with _LOCK:
        proc = _STATE["proc"]
        log = _STATE["log"]
        _STATE["proc"] = None
        _STATE["log"] = None
        _STATE["mode"] = None
        if proc is None:
            if log is not None:
                try:
                    log.close()
                except Exception:  # noqa: BLE001
                    pass
            return
        try:
            if proc.poll() is None:
                try:
                    write_message(proc.stdin, {"id": 0, "op": "shutdown"})
                    proc.wait(timeout=5)
                except Exception:  # noqa: BLE001
                    proc.kill()
                    proc.wait(timeout=5)
        finally:
            for stream in (proc.stdin, proc.stdout):
                try:
                    if stream is not None:
                        stream.close()
                except Exception:  # noqa: BLE001
                    pass
            if log is not None:
                try:
                    log.close()
                except Exception:  # noqa: BLE001
                    pass


def _start_locked() -> None:
    if alive():
        return
    # A previous stop that raced can leave a dying child; wait briefly so we do not stack workers.
    proc = _STATE.get("proc")
    if proc is not None and proc.poll() is None:
        try:
            proc.wait(timeout=2)
        except Exception:  # noqa: BLE001
            try:
                proc.kill()
                proc.wait(timeout=2)
            except Exception:  # noqa: BLE001
                pass
        _STATE["proc"] = None
    # Never PIPE stderr without a reader: model load progress fills the pipe and deadlocks the child.
    log_path = os.environ.get("SYMBIKNOW_SENSES_WORKER_LOG") or os.path.join(
        os.environ.get("TMPDIR") or os.environ.get("TMP") or "/tmp", f"symbiknow-sense-worker-{os.getpid()}.log"
    )
    mode = _mode()
    command = _command(mode)
    log = open(log_path, "ab")  # noqa: SIM115 - kept open for the child's lifetime
    proc = subprocess.Popen(
        command,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=log,
        env=_child_env(mode),
        bufsize=0,
    )
    ready = read_message(proc.stdout)
    if not ready or ready.get("op") != "ready" or proc.poll() is not None:
        try:
            log.flush()
            err = Path(log_path).read_bytes()[-4000:]
        except Exception:  # noqa: BLE001
            err = b""
        raise RuntimeError(f"sense worker failed to start: {err.decode('utf-8', 'replace')}")
    _STATE["proc"] = proc
    _STATE["log"] = log
    _STATE["log_path"] = log_path
    _STATE["mode"] = mode
    _STATE["loads"] += 1


def ensure() -> None:
    with _LOCK:
        _start_locked()


def _log_tail() -> str:
    path = _STATE.get("log_path")
    if not path:
        return ""
    try:
        return Path(path).read_text(errors="replace")[-2000:]
    except Exception:  # noqa: BLE001
        return ""


def call(op: str, **payload) -> Any:
    """Send one request to the worker. Restarts once if the previous child has died."""
    import time

    with _LOCK:
        try:
            if not alive():
                if _STATE["loads"]:
                    _STATE["restarts"] += 1
                _start_locked()
            proc = _STATE["proc"]
            request_id = _STATE["next_id"]
            _STATE["next_id"] = request_id + 1
            message = {"id": request_id, "op": op, **payload}
            write_message(proc.stdin, message)
            reply = read_message(proc.stdout)
        except WorkerUnavailable:
            raise
        except Exception:
            # Broken pipe / crash: drop the child and try once more.
            detail = _log_tail()
            stop()
            _STATE["restarts"] += 1
            try:
                _start_locked()
                proc = _STATE["proc"]
                request_id = _STATE["next_id"]
                _STATE["next_id"] = request_id + 1
                write_message(proc.stdin, {"id": request_id, "op": op, **payload})
                reply = read_message(proc.stdout)
            except Exception as exc:
                raise RuntimeError(f"sense worker failed after restart: {exc}\n{detail}") from exc
        _STATE["last_used"] = time.monotonic()
        if reply is None:
            detail = _log_tail()
            stop()
            raise RuntimeError("sense worker closed the pipe\n" + detail)
        if reply.get("id") != request_id:
            stop()
            raise RuntimeError(f"sense worker reply id mismatch: expected {request_id}, got {reply.get('id')}")
        if not reply.get("ok"):
            raise RuntimeError(reply.get("error") or "sense worker failed")
        result = reply.get("result")
        if op == "encode_eyes":
            return unpack_f32(result)
        return result


def worker_stats() -> dict[str, Any]:
    with _LOCK:
        return {
            "mode": _STATE["mode"] if alive() and _STATE["mode"] else _mode(),
            "alive": alive(),
            "pid": None if not alive() else _STATE["proc"].pid,
            "starts": _STATE["loads"],
            "restarts": _STATE["restarts"],
        }
