# symbiknow 0.1.2 (brain-v0.1.2)

Wheel: `symbiknow-0.1.2-py3-none-any.whl`. Brain screens stay on `brain-ui-0.1.0.tgz`.

## What changed
- Pointer is Ettin 17M (`cross-encoder/ettin-reranker-17m-v1`). The ONNX file is 68 MB, down from 571 MB.
  A score shift of −7.05302 keeps the answer cutoff at 3.0.
- Ask scores lines from the best 5 passages, and at most 48 lines.
- PDF layout uses the same Heron model on ONNX Runtime. Text-layer PDFs skip OCR.
- Opt-in lean path: `SYMBIKNOW_SENSES_IDLE_SECONDS` above 0 runs senses in `symbiknow-sense-worker`
  (ONNX Runtime) and exits that process when idle, so Linux gives the RAM back.
  The wheel ships the worker and `libonnxruntime` for macOS arm64, Linux aarch64 and Linux x86_64.
- The three ONNX models (about 900 MB) are release assets, not in the wheel or Git.
  Place them in `<data-dir>/models/senses/onnx/`.

## Measured on Linux ARM, same 40-file bench
| | 0.1.1 | 0.1.2 lean path |
|---|---:|---:|
| Search | 1.8 s | 0.26 s |
| Ask | 5.5 s | 0.61 s |
| RAM while searching | 1,703 MB | 1,157 MB |
| RAM while indexing | 2,545 MB | 1,901 MB |
| RAM when idle | 168 MB | 171 MB |

Right file stayed in the top 3 on 20/20 searches. On 152 real questions, Ettin after Eyes puts the right file first on 144 of 152 (was 147) and the exact line first on 131 of 152 (was 144). Eyes and Change weights are unchanged.

## Install
`uv add "symbiknow @ https://github.com/benrben/symbiknow/releases/download/brain-v0.1.2/symbiknow-0.1.2-py3-none-any.whl"`

To take the measured speed, also set `SYMBIKNOW_SENSES_IDLE_SECONDS=300` and download:

- `eyes.onnx`
- `pointer.onnx`
- `change.onnx`

from the same release into `<data-dir>/models/senses/onnx/`.
