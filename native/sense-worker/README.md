# Symbiknow sense worker (ONNX Runtime)

`symbiknow-sense-worker` runs the eyes, pointer and change senses on ONNX Runtime with no torch. It speaks
the same length-prefixed JSON protocol (4-byte big-endian length + UTF-8 JSON on stdin/stdout) as
`backend/symbiknow/senses/worker_io.py`. stdout carries protocol frames only; errors go to stderr.

## Build

```sh
cargo build --release --manifest-path native/sense-worker/Cargo.toml
```

The default `download-binaries` feature fetches a prebuilt ONNX Runtime at build time (needs access to
`cdn.pyke.io`). Without that, link a system library at run time instead:

```sh
cargo build --release --manifest-path native/sense-worker/Cargo.toml \
  --no-default-features --features load-dynamic
ORT_DYLIB_PATH=/path/to/libonnxruntime.so symbiknow-sense-worker   # needs ONNX Runtime 1.31+ (API 31)
```

When `ORT_DYLIB_PATH` is unset, a `libonnxruntime*` file next to the binary is used. On Apple Silicon,
`scripts/brain/build_native.sh sense-worker` does the load-dynamic build and copies the onnxruntime dylib from the
project venv (ONNX Runtime 1.32.0 works with this crate's API level 31).

### Linux aarch64 (Docker on Apple Silicon or any host with Docker)

The packaged sense worker is not built in CI yet; produce it locally with `load-dynamic` and a wheel
`libonnxruntime.so` (pip `onnxruntime` inside the container — no `cdn.pyke.io` at compile time):

```sh
scripts/brain/build_native.sh sense-worker-linux-aarch64
# → backend/symbiknow/_native/linux-aarch64/symbiknow-sense-worker
# → backend/symbiknow/_native/linux-aarch64/libonnxruntime*.so*
```

Uses `rust:1-bookworm` on `linux/arm64`, named Docker volumes for cargo registry/target, and the same
layout as macOS (binary + ORT shared library in `_native/<platform>/`). For amd64:
`scripts/brain/build_native.sh sense-worker-linux-x86_64`.

Repeatable Linux RSS benches use a labeled throwaway container (`fa-brain-lean=1`); see
`research/brain-onnx/NUMBERS.md`. That image is `python:3.12-slim` only — install Rust there or copy the
built `_native/linux-aarch64/` tree into the mount before `SYMBIKNOW_SENSES_WORKER=rust` benches.

## Models

`{SYMBIKNOW_SENSES_DIR}/onnx/{eyes,pointer,change}.onnx` and
`{SYMBIKNOW_SENSES_DIR}/{eyes,pointer,change}/tokenizer.json`. Model inputs are `input_ids` and
`attention_mask` (int64); the output is named `out`.

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `SYMBIKNOW_SENSES_DIR` | `models/senses` | Folder holding `onnx/` and the per-sense tokenizer folders |
| `SYMBIKNOW_SENSES_RESIDENT` | `pair` | `pair` (eyes+pointer), `one`, or `all` |
| `SYMBIKNOW_SENSES_BATCH` | `16` | Eyes batch size and cross-encoder token-budget multiplier |
| `SYMBIKNOW_SENSES_ORT_ARENA` | off | Set `1` to enable CPU arena + mem-pattern |
| `SYMBIKNOW_SENSES_ONNX_QUANT` | — | Set `int8` to load `pointer.int8.onnx` / `change.int8.onnx` when present |
| `SYMBIKNOW_SENSES_THREADS` | CPU count | ONNX Runtime intra-op threads (inter-op is 1) |
| `SYMBIKNOW_POINTER_WINDOW_WORDS` | `128` | Pointer passage window in words; `0` = whole passages |

## Ops

`ping`, `encode_eyes`, `pointer_scores`, `change_scores`, `change_scores_between`, `unload`, `stats`,
`shutdown`. Unit tests: `cargo test --manifest-path native/sense-worker/Cargo.toml`.
