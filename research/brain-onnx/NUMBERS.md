# Senses lean — Linux numbers (repeatable)

Branch: `feat/senses-lean` on worktree `/Users/benreich/Projects/symbiknow-wt-lean`.
Built: **A** (child that exits on idle) + **B** (Rust/ONNX child; Python torch child removed after parity) + **D** (batch 2 in the child) + Docling/sense serialize.
Not built: **C** eager unload.

## Linux before / after

Same shape: `IDLE_SECONDS=300`, 40 docs + searches + asks, idle wait 330 s.
“Before” = in-process torch unload. “A” = Python torch child (`bench-linux-final.json`). “B” = Rust/ONNX child.

| | before | A torch child | B batch2/one | B batch8/one | B batch16/pair + line cap | B batch8/all |
|---|---:|---:|---:|---:|---:|---:|
| after idle | ~2,182 | **167** | **166** | **169** | **168** | **172** |
| peak search | 2,606 | 2,329 | 1,090 | **1,235** | 1,703 | 1,967 |
| peak ask | — | 2,184 | 987 | **1,223** | 1,701 | 1,975 |
| peak index | — | 2,918 | 1,895 | **1,910** | 2,545 | 2,612 |
| search median ms | — | **1,488** | 8,776 | 2,395 | **1,787** | 1,563 |
| ask median ms | — | **4,432** | 19,962 | 8,705 | **5,503** | 14,566 |
| top 3 | — | 20/20 | 20/20 | 20/20 | **20/20** | 20/20 |

Latest lean defaults: child **batch 16**, `RESIDENT=pair` (eyes+pointer preloaded), Ask line scoring **5 passages / max 48 lines**, ORT arena off. Ask is still ~1.2× torch (5.5 s vs 4.4 s) but ~37% faster than batch8/one. JSON: `bench-linux-rust-fast-pair.json`.

Idle diagnose (inline unload, Eyes only): after unload RSS stayed ~1,563 MB, almost all Anonymous Private_Dirty; no large `gc` objects; torch/mkldnn still imported. Fix: exit the child process.

Focused idle after one/40 docs with worker: ~135–189 MB parent, `libtorch` not in parent maps.

## Repeat the Linux numbers

```sh
# labeled container; remove only by this label
docker rm -f $(docker ps -aq --filter label=fa-brain-lean=1) 2>/dev/null
docker run --label fa-brain-lean=1 --name fa-brain-lean-bench -d --platform linux/arm64 \
  -v "$PWD":/work -v "$PWD/models/senses":/models/senses:ro \
  -e UV_PROJECT_ENVIRONMENT=/venv -w /work python:3.12-slim sleep infinity
docker exec fa-brain-lean-bench bash -lc '
  apt-get update -qq && apt-get install -y -qq curl ca-certificates build-essential lsof procps >/dev/null
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
  UV_PROJECT_ENVIRONMENT=/venv uv sync
'
docker exec -e PATH=/venv/bin:/root/.local/bin:/usr/bin:/bin -e UV_PROJECT_ENVIRONMENT=/venv \
  fa-brain-lean-bench /venv/bin/python scripts/brain/bench.py \
  --label lean --port 8822 --data-dir /tmp/lean/data --cwd /work \
  --admin-token-file /tmp/lean/token --brain --no-gpu-lock --settle 5 --idle-wait 330 \
  --env SYMBIKNOW_BRAIN_MODELS_SOURCE=/models/senses \
  --env SYMBIKNOW_SENSES_DEVICE=cpu \
  --env SYMBIKNOW_SENSES_RESIDENT=one \
  --env SYMBIKNOW_SENSES_IDLE_SECONDS=300 \
  --env SYMBIKNOW_SENSES_WORKER=auto \
  -- /venv/bin/symbiknow-brain serve --data-dir /tmp/lean/data --port 8822 \
     --admin-token-file /tmp/lean/token
docker rm -f $(docker ps -aq --filter label=fa-brain-lean=1)
```

Parity (the numbers above were measured with the former Python child; it is now gone): `python scripts/brain/compare_resident.py backends --cwd . --device cpu --limit 8`.

## Settings

| env | default | lean Linux |
|---|---|---|
| `SYMBIKNOW_SENSES_RESIDENT` | `pair` | `pair` (Ask-friendly) or `one` (lower peak) |
| `SYMBIKNOW_SENSES_IDLE_SECONDS` | `0` | `300` |
| `SYMBIKNOW_SENSES_WORKER` | `auto` (= rust ONNX child when idle>0, else inline) | `auto` |
| `SYMBIKNOW_SENSES_BATCH` | 16 | 16 |
| `SYMBIKNOW_POINTER_LINES` | 5 | 5 (was 10; set 10 for denser quote hunting) |
| `SYMBIKNOW_POINTER_LINE_CAP` | 48 | 48 |

## Not done

- Ask still ~1.2× torch (5.5 s vs 4.4 s). Remaining gap is ORT ModernBert vs torch on ARM CPU.
- Optional `*.int8.onnx` for pointer/change (export script); opt-in via `SYMBIKNOW_SENSES_ONNX_QUANT=int8` — not faster on ORT 1.32 ARM in our microbench.
- macOS CPU/GPU re-bench not re-run (MPS stays inline torch when idle=0).
- Publish `brain-v0.1.2` wheel for Factory Anything (binaries built for darwin-arm64 + linux-aarch64 + linux-x86_64; ONNX exported locally, not in the wheel).

## Option B progress (2026-12-01)

- ONNX export OK (`models/senses/onnx/{eyes,pointer,change}.onnx`).
- Python ORT vs torch (`compare_onnx.py`): PASS. eyes max_abs 7.0e-7, pointer 1.5e-5, change 9.3e-6; decisions match.
- Rust worker vs torch (`compare_rust_worker.py`): PASS. eyes 8.3e-7, pointer 1.5e-5, change 9.7e-6; decisions match (tol 2e-5).
- Rust vs inline torch, full sense sequence (`compare_resident.py backends --limit 8`, batch pinned to 8 on both sides): PASS. eyes 1.3e-6, pointer 6.6e-6, change 6.2e-6.
- Caveat: unpinned, the child worker batches 2 and inline torch batches 8. Padding differences alone move one pointer pair by up to 3.6e-5 (torch batch 1 vs 12 differs by about the same). Not a Rust bug: Python ORT matches torch to 2.7e-6 on that pair at the same batching.
- **Parity PASS; Python torch child removed (2026-12-01).** `symbiknow.senses.worker` is deleted. `SYMBIKNOW_SENSES_WORKER` `process` and `rust` are now the same child (`symbiknow-sense-worker`, ONNX Runtime); `auto` with idle>0 starts that child with no fallback to a Python child. A missing binary or `models/senses/onnx/*.onnx` raises an error naming `scripts/brain/export_senses_onnx.py` and `scripts/brain/build_native.sh sense-worker`.
- **Inline torch kept** (`SYMBIKNOW_SENSES_WORKER=inline`, the default when idle=0) for GPU/MPS and for unit tests that fake `_build`. `sentence-transformers` is still a dependency for it.
- `compare_resident.py workers` (inline vs Python child) is removed; use `backends`.
