# Linux idle hold (measured 2026-12-01, python:3.12-slim arm64)

Config: `SYMBIKNOW_SENSES_WORKER=inline`, `RESIDENT=one`, Eyes load then `unload()`.

| step | RSS MiB | loaded | Private_Dirty MiB | Anonymous MiB |
|---|---:|---|---:|---:|
| start | 22 | [] | 12 | 12 |
| after Eyes | 1599 | [eyes] | 1227 | 1227 |
| after unload | 1563 | [] | 1045 | 1191 |
| after second unload | 1732 | [] | 1213 | 1359 |

Findings:
- `_MODELS` is empty; no large objects in `gc.get_objects()`.
- `torch` and `sentence_transformers` stay imported; oneDNN/mkldnn enabled.
- Almost all residual RSS is anonymous Private_Dirty outside a Python-visible model ref.
- `malloc_trim` alone cannot reclaim it (earlier Factory run); here unload freed only ~36 MiB.

Fix used: run senses in a child process and **exit the child** on idle/unload so the OS returns the pages.
