# Brain senses RAM prototype (torch vs ONNX Runtime vs int8) - all numbers MEASURED on this Mac (M-series, 18 cores, macOS)

Folder: this one. Nothing outside it was written. No server started, ports 2024/8790 untouched. Research only, no git.

## Caveat that matters
The Mac was busy with other sessions the whole time (load average 8 to 35). Times are noisy (same variant: eyes 200 passages 21 to 31 s).
RSS "after workload" can drop because macOS compresses pages; trust the PEAK (ru_maxrss, bytes on macOS) more. ORT peaks vary run to run
(same config int8 + no-arena: 1.31, 1.54, 1.92, 2.0 GB), so I give ranges.

## What the code does (read from symbiknow 0.1.1 in wt-ram/.venv, read-only)
- senses/runtime.py: `_model()` is `@lru_cache(maxsize=6)`; eyes = SentenceTransformer(trust_remote_code, UltraBERT), pointer/change = CrossEncoder (ModernBERT). dtype float32 on CPU. Batch 8; cross-encoders are grouped by a token budget of 8 x max_tokens (8 x 640 = 5120 tokens per group). Change decision: `logit > 0` = "changed".
- Idle unload does NOT free the models. `SYMBIKNOW_MODEL_IDLE_SECONDS` -> `ModelManager._unload()` -> `EyesRuntime.clear()`, which only empties MPS/CUDA caches, then sets `self.runtime = None`. `EyesRuntime` holds no model. The model lives in `senses.runtime._model` (lru_cache) and nothing ever calls `_model.cache_clear()` (only `_check.cache_clear` exists, in brain/runtime.py). Measured with the real package (`idle_unload_check.py`): RSS after first Eyes call 1182 MB; after `unload_idle(force=True)` 1182 MB (manager says loaded=False, senses cache still holds 1 model); after `senses.runtime._model.cache_clear()` 705 MB. So a one-line fix (clear that cache on unload) frees about 480 MB for Eyes alone (measured); for all three it would be up to about 1.6 GB (inferred: 2.03 GB loaded minus 0.42 GB torch import, not measured with the real package).
- Vector index = LanceDB (`search/index.py`): table `chunks`, `vector` column fixed-size list float32, IVF_SQ cosine index when >= 1024 chunks, on disk (`<brain>/index`, 160 MB for the live Brain), opened lazily (`lancedb.connect`, lru_cache 8). Not a RAM-resident array; its RSS is page cache / Lance's own cache and was not measured here.

## Setup
Own venv `.venv` (uv, python 3.12.15): torch 2.14.1, transformers 5.19.0, sentence-transformers 6.1.0, tokenizers 0.23.3, numpy 2.5.4, scipy 1.18.1, safetensors 0.8.0, psutil 7.2.2 (same as wt-ram/.venv) + onnx 1.23.2, onnxruntime 1.32.0, onnxscript, einops. Models copied (read-only source) to `senses/` (714 MB, float16 on disk). Torch default threads here = 6; runs use 4 unless noted.
ONNX export: `torch.onnx.export(dynamo=False, opset 17)` of tokenizer-free wrapper (transformer + pooling + dense chain), dynamic batch and sequence. Tokenisation with the `tokenizers` package (no torch in the ORT processes: `torch_imported=false` verified). ORT fp32 gives the same numbers as torch (below), so the export is faithful.
Test data: 1063 passages of ~300 words from /Users/benreich/Projects/FactoryAnything/docs (62 md files, read-only); 39 questions I wrote with a gold passage; 200 line pairs (100 same-fact rewordings by synonym rules, 100 changed details: number or word swapped) made by rules from real doc lines, so labels are rough (the reference itself scores 92.5% on them; use "agreement with reference" as the real metric). Eyes quality corpus = 450 passages (all 39 gold + reference top-8 hard negatives + random fill) to keep runtime sane (full 1063 was only used for the reference). Pointer reranks the reference top-20 (from the full 1063) per question.
Workload (identical in every variant): eyes 200 passages (avg about 450 tokens, truncated at 640) batch 8; pointer 40 (question, 128-word window) pairs; change 200 line pairs. Run twice in the same process; table shows run 1.

## Memory and speed (MB; seconds; 4 threads unless noted; "all" = eyes+pointer+change in one process)
Main table (the clean re-runs, load average about 8 to 11). Base python 33 MB; plain `import torch, sentence_transformers` = 418 MB (6 default threads).

| variant | RSS after import | RSS after load | peak during load | peak after workload | load s | workload s eyes/pointer/change |
|---|---|---|---|---|---|---|
| python + import torch, sentence_transformers only | 418 | - | - | 418 | 2.9 import | - |
| torch fp32 all (reference, = what Brain does) | 417 | 2028 | 2127 | 2467 (first run 2300) | 0.5 | 26.4 / 2.7 / 1.9 |
| torch fp32 all, torch default threads (6) | 417 | 2029 | 2123 | 2464 | 0.9 | 29.9 / 3.1 / 2.3 |
| torch fp32 eyes alone | 418 | 1091 | 1335 | 1379 | 0.3 | 27.1 |
| torch fp32 pointer alone | 417 | 1085 | 1323 | 1407 | 0.3 | 3.0 |
| torch fp32 change alone | 418 | 757 | 831 | 876 | 0.2 | 2.1 |
| torch fp16 weights all (SMALL workload 1/8) | 416 | 538 | 545 | 1289 | 0.5 | 55.2 / 4.5 / 1.9 for 25/5/25 items (= about 17x slower than fp32) |
| torch bf16 weights all (SMALL workload 1/8) | 417 | 1290 | 1390 | 1475 | 0.7 | 67.5 / 5.9 / 2.7 for 25/5/25 (about 20x slower) |
| torch fp32 all, SMALL workload (for comparison with the two above) | 418 | 2026 | 2125 | 2354 | 0.6 | 3.3 / 0.4 / 0.3 for 25/5/25 |
| ORT fp32 all, default arena | 64 | 1980 | 1980 | 3478 | 0.9 | 31.6 / 5.1 / 3.2 |
| ORT fp32 all, no arena | 64 | 1970 | 1970 | 2738 (earlier run 2405) | 0.7 | 21.1 / 3.3 / 2.2 |
| ORT fp32 all, no arena, prepacking off | 64 | 1972 | 1972 | 2571 | 0.6 | 21.9 / 3.3 / 2.2 |
| ORT int8 all (QInt8 weights, per-channel), default arena | 64 | 1174 | 1174 | 2646 | 0.7 | 29.5 / 3.3 / 2.6 |
| ORT int8 all, no arena | 64 | 1173 | 1173 | 2005 (other runs 1539, 1919) | 0.7 | 28.5 / 3.1 / 2.2 |
| ORT mixed: eyes fp32 + pointer/change int8, no arena | 64 | 1510 | 1510 | 2143 | 0.8 | 21.6 / 3.1 / 2.2 |
| ORT int8 all, no arena, threads 1 / 2 / 4 / default | 64 | 1173 | 1173 | 1764 / 1725 / 1539 / 1941 | 0.7 | eyes 74 / 51 / 37 / 19 s |
| ORT fp32 all, no arena, threads 2 | 64 | 1976 | 1976 | 2745 | 0.8 | 36.5 / 4.8 / 3.7 |
| ORT fp32 alone, no arena: eyes / pointer / change | 64 | 738 / 735 / 409 | 1037 / 1043 / 660 | 1242 / 1760 / 660 | 0.3 | 25.8 / 4.3 / 2.9 |
| ORT int8 alone, no arena: eyes / pointer / change | 64 | 415 / 432 / 283 | 715 / 736 / 531 | 893 / 1460 / 531 | 0.3 | 34.5 / 3.6 / 2.6 |

Smaller batches ("lean": eyes batch 2 instead of 8, cross-encoder token groups of 1 x 640 instead of 8 x 640). Speed did not get worse:

| variant | peak after workload | workload s eyes/pointer/change |
|---|---|---|
| torch fp32 all, lean | 2142 (was 2300 to 2467) | 30.7 / 3.7 / 4.4 |
| ORT fp32 all, no arena, lean | 2216 (was 2405 to 2738) | 19.5 / 2.7 / 2.3 |
| ORT mixed (eyes fp32, rest int8), lean | 1756 | 20.0 / 2.5 / 2.3 |
| ORT int8 all, lean | 1309 | 27.2 / 2.6 / 2.2 |
| ORT int8 pointer alone, group 8 -> 2 -> 1 | 1460 -> 863 -> 724 | 3.6 -> 2.7 -> 2.5 |
| ORT fp32 eyes alone, batch 8 -> 4 -> 2 | 1242 -> 1041 -> 1038 | 25.8 -> 20.6 -> 20.0 |

## Quality vs torch fp32 reference (39 questions, 450-passage corpus, 200 change pairs)
| variant | eyes cos mean / min | eyes top-1 / top-10 gold hit | top-10 overlap with ref | pointer top-1 gold | pointer top-1 same as ref | pointer Spearman | change same decision | change flips |
|---|---|---|---|---|---|---|---|---|
| torch fp32 (reference) | 1 / 1 | 0.641 / 0.846 | 1.00 | 0.897 | - | - | - | - |
| ORT fp32 | 1.0000 / 1.0000 (diff < 1e-5) | 0.641 / 0.846 | 1.00 | 0.897 | 39/39 | 1.000 | 200/200 | 0 |
| ORT int8 (all three) | 0.961 / 0.899 | 0.564 / 0.821 | 0.923 | 0.897 | 37/39 (0.949) | 0.962 | 198/200 (0.99) | 2 |
| eyes only int8, MLP only | 0.970 / 0.956 | 0.590 / 0.795 | 0.905 | - | - | - | - | - |
| eyes only int8, attention only | 0.992 / 0.984 | 0.615 / 0.821 | 0.954 | - | - | - | - | - |
| torch fp16 weights, eyes, 40 passages | 0.9999 / 0.9996 | not run | - | - | - | - | - | - |
| torch bf16 weights, eyes, 40 passages | about 1.0000 / 0.9967 (vectors not unit length) | not run | - | - | - | - | - | - |
(Changed-vs-reworded label accuracy on my rough labels: 0.925 for ORT fp32, ORT int8 and the reference alike.) Eyes int8 hurts: it needs a full re-index anyway because stored vectors would no longer match. Pointer and change int8 are close (same gold accuracy; pointer's top-1 moved on 2 of 39 questions; change flipped 2 of 200).

## Repeat it
```
P=<this folder>; cd $P
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python torch==2.14.1 transformers==5.19.0 sentence-transformers==6.1.0 tokenizers==0.23.3 numpy==2.5.4 scipy==1.18.1 safetensors==0.8.0 psutil==7.2.2 onnx onnxruntime onnxscript einops
cp -R /Users/benreich/Projects/FactoryAnything/.factory/brain/models/senses senses
.venv/bin/python build_passages.py   # then data_questions.json (hand-written, in folder), build_change_pairs.py
.venv/bin/python export_onnx.py && .venv/bin/python quantize_int8.py
.venv/bin/python run_variant.py --name torch_fp32_all_t4 --quality     # must be first: it writes the reference + candidates
# subset.json (450 passages) is made by the snippet in the log of this session; it is saved in out/
./run_all.sh ; ./run_all2.sh ; ./run_all3.sh ; ./run_all4.sh            # variants (run_all.sh's bf16 full run was cut, see below)
.venv/bin/python analyze.py ; .venv/bin/python make_tables.py          # quality + tables
.venv/bin/python eyes_int8_variants.py mlp ; .venv/bin/python eyes_int8_variants.py attn
.venv/bin/python idle_unload_check.py   # needs the wt-ram venv (symbiknow): use <wt-ram>/.venv/bin/python
```
Raw per-variant numbers: `out/*.json`, vectors/scores: `out/*.npz`, quality: `out/quality_summary.json`.

## What I could not do / limits
- Full bf16 run with quality: killed after 30 min (bf16 and fp16 are 17 to 20x slower than fp32 on this CPU). Only a 1/8 workload and an eyes-only cosine check exist. No pointer/change quality in bf16/fp16.
- Timing is noisy (busy machine); memory peaks of ORT vary by about +-300 MB between identical runs. Differences smaller than that are not real.
- "Linux server" behaviour not measured (this is macOS arm64; RSS accounting and allocator differ there; ORT/torch may use less or more).
- Change test pairs are rule-made, not real version-history edits; question set has 39 not 40 questions; only 450-passage corpus for variants.
- ORT session options tried: arena off (big win for fp32: -0.7 to -1.1 GB peak), mem pattern off, prepacking off (no clear win), threads. Not tried: external-data/mmap weights, ORT-format models, fp16 ORT, static int8 with calibration, Gather (embedding table) quantization, smaller max_tokens.
- Nothing measured for LanceDB RSS.
