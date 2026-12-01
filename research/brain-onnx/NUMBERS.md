# Senses lean — Linux numbers (repeatable)

Branch: `feat/senses-lean` on worktree `/Users/benreich/Projects/symbiknow-wt-lean`.
Built: **A** (Python sense worker) + **D** (batch 2 in process mode) + conversion/sense serialize on Docling path.
Not built: **B** Rust/ONNX (idle target already met; peak still model-sized), **C** eager unload.

## Linux before / after

Same shape as the earlier Factory run: `RESIDENT=one`, `IDLE_SECONDS=300`, 40 docs + searches + asks.
“Before” = `feat/senses-one-at-a-time-rev` in-process unload (Factory Anything Linux).
“After” = this branch, `bench-linux-final.json` (idle wait 330 s so the 300 s timer has fired).

| | before | after (final) |
|---|---:|---:|
| Linux CPU after idle | ~2,182 MB | **167 MB** |
| Linux peak search RSS | 2,606 MB | 2,329 MB |
| Linux peak ask RSS | (in peak) | 2,184 MB |
| Linux peak index RSS | (in peak) | 2,918 MB |
| Search median (poll) | — | 1,488 ms |
| Ask median | — | 4,432 ms |
| target in top 3 | — | 20/20 |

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

Parity: `python scripts/brain/compare_resident.py workers --cwd . --device cpu --limit 8` → IDENTICAL.

## Settings

| env | default | lean Linux |
|---|---|---|
| `SYMBIKNOW_SENSES_RESIDENT` | `all` | `one` |
| `SYMBIKNOW_SENSES_IDLE_SECONDS` | `0` | `300` |
| `SYMBIKNOW_SENSES_WORKER` | `auto` (= process when idle>0) | `auto` |
| `SYMBIKNOW_SENSES_BATCH` | 8 in-process / 2 in process-worker | (default) |

## Not done

- Rust/ONNX worker (B): would cut ~0.3–0.4 GB working-set base; models stay the same size. Idle already fixed by process exit.
- Index/search peak still above a strict 2.0 GB (model + scratch in the child).
- macOS CPU/GPU re-bench not re-run on this pass (code path for MPS still in-process or worker with one GPU thread; defaults unchanged when idle=0).
