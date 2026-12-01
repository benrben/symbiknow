"""Sense worker child: loads and runs the three models in this process, exits when asked.

Started by symbiknow.senses.process. Always runs with SYMBIKNOW_SENSES_WORKER=inline so it does not
spawn another worker. The parent process reclaims Linux RAM by exiting this child after idle unload.
"""

from __future__ import annotations

import os
import sys
import traceback


def main() -> int:
    # Never nest workers: this process owns the torch models.
    os.environ["SYMBIKNOW_SENSES_WORKER"] = "inline"
    # Keep CUDA/MPS selection from the parent; default device env is already inherited.

    from symbiknow.senses import runtime
    from symbiknow.senses.worker_io import pack_f32, read_message, write_message

    stdin = sys.stdin.buffer
    # Keep the real stdout solely for length-prefixed replies. Libraries print progress to stdout and would
    # corrupt the protocol (seen as "pipe closed mid-body" once a batch is large enough to print).
    protocol_out = sys.stdout.buffer
    sys.stdout = sys.stderr
    write_message(protocol_out, {"op": "ready", "pid": os.getpid()})

    while True:
        message = read_message(stdin)
        if message is None:
            return 0
        request_id = message.get("id")
        op = message.get("op")
        try:
            if op == "ping":
                result = {"pid": os.getpid()}
            elif op == "encode_eyes":
                vectors = runtime.encode_eyes(message["inputs"])
                result = pack_f32(vectors)
            elif op == "pointer_scores":
                result = runtime.pointer_scores(message["query"], [tuple(p) for p in message["passages"]])
            elif op == "change_scores":
                result = runtime.change_scores(
                    [tuple(pair) for pair in message["pairs"]], filename=message.get("filename")
                )
            elif op == "change_scores_between":
                pairs = [((a[0], a[1]), (b[0], b[1])) for a, b in message["pairs"]]
                result = runtime.change_scores_between(pairs)
            elif op == "unload":
                names = message.get("names")
                result = runtime.unload(tuple(names) if names is not None else None)
            elif op == "stats":
                result = runtime.stats()
            elif op == "shutdown":
                write_message(protocol_out, {"id": request_id, "ok": True, "result": "bye"})
                return 0
            else:
                raise ValueError(f"unknown sense worker op {op!r}")
            write_message(protocol_out, {"id": request_id, "ok": True, "result": result})
        except Exception as exc:  # noqa: BLE001 - send the error to the parent; keep serving
            write_message(
                protocol_out,
                {
                    "id": request_id,
                    "ok": False,
                    "error": f"{type(exc).__name__}: {exc}",
                    "trace": traceback.format_exc(),
                },
            )


if __name__ == "__main__":
    raise SystemExit(main())
