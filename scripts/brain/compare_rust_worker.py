#!/usr/bin/env python3
"""Parity harness: symbiknow-sense-worker (Rust/ONNX) vs inline torch on the same inputs.

Speaks the length-prefixed JSON protocol from symbiknow.senses.worker_io. Torch reference uses
SYMBIKNOW_SENSES_WORKER=inline. Exits 2 when the worker binary or ONNX models are missing.
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import numpy as np

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "backend"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from compare_onnx import (  # noqa: E402
    ABS_TOL,
    COS_TOL,
    build_workload,
    cross_metrics,
    eyes_metrics,
    metrics_ok,
    missing_onnx,
    missing_torch_models,
    onnx_dir,
    print_table,
    senses_dir,
)
from symbiknow.core.native import find as find_native  # noqa: E402
from symbiknow.senses.worker_io import read_message, unpack_f32, write_message  # noqa: E402


class RustWorker:
    def __init__(self, binary: Path, env: dict[str, str]):
        self._proc: subprocess.Popen[bytes] | None = None
        self._binary = binary
        self._env = env

    def start(self) -> None:
        log_path = os.path.join(tempfile.gettempdir(), f"symbiknow-sense-worker-{os.getpid()}.log")
        self._log = open(log_path, "ab")  # noqa: SIM115
        self._proc = subprocess.Popen(
            [str(self._binary)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=self._log,
            env=self._env,
            bufsize=0,
        )
        assert self._proc.stdout is not None
        ready = read_message(self._proc.stdout)
        if not ready or ready.get("op") != "ready" or self._proc.poll() is not None:
            tail = self._log_tail(log_path)
            raise RuntimeError(f"rust sense worker failed to start:\n{tail}")
        self._next_id = 1

    def _log_tail(self, path: str) -> str:
        try:
            return Path(path).read_text(errors="replace")[-4000:]
        except OSError:
            return ""

    def close(self) -> None:
        proc = self._proc
        if proc is None:
            return
        try:
            if proc.poll() is None and proc.stdin is not None:
                write_message(proc.stdin, {"id": 0, "op": "shutdown"})
                proc.wait(timeout=30)
        except Exception:  # noqa: BLE001
            proc.kill()
            proc.wait(timeout=5)
        finally:
            for stream in (proc.stdin, proc.stdout):
                if stream is not None:
                    stream.close()
            if hasattr(self, "_log"):
                self._log.close()
        self._proc = None

    def call(self, op: str, **payload: Any) -> Any:
        proc = self._proc
        if proc is None or proc.poll() is not None:
            raise RuntimeError("rust sense worker is not running")
        assert proc.stdin is not None and proc.stdout is not None
        request_id = self._next_id
        self._next_id += 1
        write_message(proc.stdin, {"id": request_id, "op": op, **payload})
        reply = read_message(proc.stdout)
        if reply is None:
            raise RuntimeError("rust sense worker closed the pipe")
        if reply.get("id") != request_id:
            raise RuntimeError(f"reply id mismatch: expected {request_id}, got {reply.get('id')}")
        if not reply.get("ok"):
            raise RuntimeError(reply.get("error") or "rust sense worker failed")
        result = reply.get("result")
        if op == "encode_eyes":
            return unpack_f32(result)
        return result


def torch_inline_env(senses: Path, extra: dict[str, str] | None = None) -> dict[str, str]:
    env = os.environ.copy()
    env["SYMBIKNOW_SENSES_WORKER"] = "inline"
    env["SYMBIKNOW_SENSES_DEVICE"] = "cpu"
    env["SYMBIKNOW_SENSES_DTYPE"] = "float32"
    env["SYMBIKNOW_SENSES_DIR"] = str(senses)
    env["SYMBIKNOW_SENSES_IDLE_SECONDS"] = "0"
    if extra:
        env.update(extra)
    return env


def run_torch_reference(workload: dict[str, object]) -> tuple[np.ndarray, list[float], list[float]]:
    from symbiknow.senses import runtime

    runtime.unload()
    eyes = np.asarray(runtime.encode_eyes(workload["eyes"]), dtype=np.float32)  # type: ignore[arg-type]

    pointer_wl = workload["pointer"]  # type: ignore[assignment]
    pointer = runtime.pointer_scores(pointer_wl["query"], pointer_wl["passages"])  # type: ignore[index]

    change_wl = workload["change"]  # type: ignore[assignment]
    change = runtime.change_scores(change_wl["pairs"], filename=change_wl["filename"])  # type: ignore[index]
    return eyes, pointer, change


def run_rust_worker(worker: RustWorker, workload: dict[str, object]) -> tuple[np.ndarray, list[float], list[float]]:
    eyes = worker.call("encode_eyes", inputs=list(workload["eyes"]))  # type: ignore[arg-type]

    pointer_wl = workload["pointer"]  # type: ignore[assignment]
    passages = [[f, t] for f, t in pointer_wl["passages"]]  # type: ignore[index]
    pointer = worker.call("pointer_scores", query=pointer_wl["query"], passages=passages)  # type: ignore[index]

    change_wl = workload["change"]  # type: ignore[assignment]
    pairs = [list(pair) for pair in change_wl["pairs"]]  # type: ignore[index]
    change = worker.call("change_scores", pairs=pairs, filename=change_wl["filename"])  # type: ignore[index]
    return eyes, pointer, change


def print_results(
    eyes: dict[str, float],
    pointer: dict[str, object],
    change: dict[str, object],
    pt: list[float],
    pp: list[float],
    ct: list[float],
    cp: list[float],
) -> bool:
    ok = metrics_ok(eyes, pointer, change)
    table = [
        ("eyes", "max_abs", f"{eyes['max_abs']:.2e}", f"<={ABS_TOL:.0e}", "yes" if eyes["max_abs"] <= ABS_TOL else "no"),
        (
            "eyes",
            "min_cosine",
            f"{eyes['min_cosine']:.8f}",
            f">={COS_TOL:.8f}",
            "yes" if eyes["min_cosine"] >= COS_TOL else "no",
        ),
        (
            "pointer",
            "max_abs",
            f"{pointer['max_abs']:.2e}",
            f"<={ABS_TOL:.0e}",
            "yes" if pointer["max_abs"] <= ABS_TOL else "no",
        ),
        (
            "pointer",
            "decisions",
            f"torch={sum(s > 0 for s in pt)} worker={sum(s > 0 for s in pp)}",
            "match",
            "yes" if pointer["decisions_match"] else "no",
        ),
        (
            "change",
            "max_abs",
            f"{change['max_abs']:.2e}",
            f"<={ABS_TOL:.0e}",
            "yes" if change["max_abs"] <= ABS_TOL else "no",
        ),
        (
            "change",
            "decisions",
            f"torch={sum(s > 0 for s in ct)} worker={sum(s > 0 for s in cp)}",
            "match",
            "yes" if change["decisions_match"] else "no",
        ),
    ]
    print(f"\nParity: inline torch vs symbiknow-sense-worker  (tolerance abs {ABS_TOL:.0e})")
    print_table([(row[0], row[1], row[2], row[3], row[4]) for row in table])
    print(f"\n{'PASS' if ok else 'FAIL'}")
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--senses-dir", type=Path, default=None)
    parser.add_argument("--repo", type=Path, default=REPO)
    parser.add_argument("--limit", type=int, default=12)
    parser.add_argument("--bin", type=Path, default=None, help="symbiknow-sense-worker binary")
    args = parser.parse_args()

    senses = senses_dir(args.senses_dir)
    missing_models = missing_torch_models(senses)
    if missing_models:
        print(f"SKIP: torch models missing under {senses}: {', '.join(missing_models)}", file=sys.stderr)
        return 2

    onnx_root = onnx_dir(senses)
    missing = missing_onnx(onnx_root)
    if missing:
        print(f"SKIP: ONNX missing under {onnx_root}: {', '.join(missing)}", file=sys.stderr)
        return 2

    binary = args.bin or find_native("symbiknow-sense-worker", env_var="SYMBIKNOW_SENSE_WORKER")
    if not binary or not Path(binary).is_file():
        print(
            "SKIP: symbiknow-sense-worker binary not found "
            "(set SYMBIKNOW_SENSE_WORKER or --bin, or build via scripts/brain/build_native.sh)",
            file=sys.stderr,
        )
        return 2

    workload = build_workload(args.repo.resolve(), args.limit)
    print(
        f"Workload: eyes={len(workload['eyes'])}, "
        f"pointer={len(workload['pointer']['pairs'])}, "  # type: ignore[index]
        f"change={len(workload['change']['inputs'])}"  # type: ignore[index]
    )

    env = torch_inline_env(senses)
    for key, value in env.items():
        os.environ[key] = value

    worker = RustWorker(Path(binary), env)
    try:
        worker.start()
        eyes_t, pointer_t, change_t = run_torch_reference(workload)
        eyes_w, pointer_w, change_w = run_rust_worker(worker, workload)
    finally:
        worker.close()

    em = eyes_metrics(eyes_t, eyes_w)
    pm = cross_metrics(pointer_t, pointer_w)
    cm = cross_metrics(change_t, change_w)
    ok = print_results(em, pm, cm, pointer_t, pointer_w, change_t, change_w)
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())