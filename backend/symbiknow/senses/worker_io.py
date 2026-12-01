"""Length-prefixed JSON messages between the Brain and a sense worker process."""

from __future__ import annotations

import base64
import json
import struct
from typing import Any

import numpy as np

_HEADER = struct.Struct(">I")


def write_message(stream, payload: dict) -> None:
    body = json.dumps(payload, separators=(",", ":"), ensure_ascii=True).encode("utf-8")
    stream.write(_HEADER.pack(len(body)))
    stream.write(body)
    stream.flush()


def _read_exact(stream, size: int) -> bytes | None:
    """Read exactly size bytes. Pipe reads on Linux often return less than asked even when more is coming."""
    chunks = []
    got = 0
    while got < size:
        chunk = stream.read(size - got)
        if not chunk:
            return None if got == 0 else b"".join(chunks)  # short read = closed
        chunks.append(chunk)
        got += len(chunk)
    return b"".join(chunks)


def read_message(stream) -> dict | None:
    header = _read_exact(stream, _HEADER.size)
    if header is None:
        return None
    if len(header) != _HEADER.size:
        raise RuntimeError("sense worker pipe closed mid-header")
    (size,) = _HEADER.unpack(header)
    body = _read_exact(stream, size)
    if body is None or len(body) != size:
        raise RuntimeError("sense worker pipe closed mid-body")
    return json.loads(body.decode("utf-8"))


def pack_f32(values) -> dict[str, Any]:
    array = np.asarray(values, dtype=np.float32)
    return {
        "dtype": "f32",
        "shape": list(array.shape),
        "data": base64.b64encode(array.tobytes()).decode("ascii"),
    }


def unpack_f32(payload: dict[str, Any]):
    if payload.get("dtype") != "f32":
        raise ValueError(f"expected f32 payload, got {payload.get('dtype')!r}")
    array = np.frombuffer(base64.b64decode(payload["data"]), dtype=np.float32)
    return array.reshape(payload["shape"]).copy()
