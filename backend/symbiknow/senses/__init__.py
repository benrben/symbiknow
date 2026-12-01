"""Symbiknow's own small local models ("senses"), shipped in the repo under models/senses (Git LFS).

  eyes     150M text embedder: the search vectors of every passage (Symbiknow searches text only)
  pointer  150M cross-encoder: re-sorts retrieved passages so the one that answers comes first
  change   68M cross-encoder on (old line, new line): did a detail change, or is it the same fact?

All three are on by default and need nothing beyond the repo checkout (torch and sentence-transformers are already
pinned). Settings, read at call time:
  SYMBIKNOW_SENSES=0              turn all three off (behaviour is then exactly the app without senses)
  SYMBIKNOW_SENSES_OFF=eyes,...   turn single senses off
  SYMBIKNOW_SENSES_DIR            another folder holding eyes/ pointer/ change/ + manifest.json
  SYMBIKNOW_SENSES_DEVICE         auto (cuda, then mps, then cpu) or a torch device name
  SYMBIKNOW_SENSES_DTYPE          float16 on a GPU, float32 on CPU by default
  SYMBIKNOW_POINTER_WINDOW_WORDS  words of each passage Pointer reads; default 128, 0 = whole passages
  SYMBIKNOW_SENSES_RESIDENT       all (default: every sense stays loaded once used) or one (only the sense in use stays
                                  in memory; asking for another drops the current one first, so the process holds one
                                  model, about 0.4-0.8 GB on CPU, instead of three). Same models, same scores.
  SYMBIKNOW_SENSES_IDLE_SECONDS   drop every loaded sense after this long without a call; default 0 = never
  SYMBIKNOW_SENSES_WORKER         auto (default: a child process when idle_seconds > 0, else in-process), process
                                  (always a child that exits on unload so Linux gets the RAM back), or inline
                                  (models in this process, the original path). Same models, same scores.
  SYMBIKNOW_SENSES_BATCH          Eyes/cross-encoder batch size; default 8 in-process, 2 for the process worker.
Weights are stored as float16 (half size) and computed in float32 on CPU. Every file is checked against
manifest.json (sha256) once per process before first use; a mismatch or an un-pulled Git LFS pointer makes the
sense unavailable with a clear reason in stats() instead of loading something else.
"""
from symbiknow.senses.runtime import (
    available, change_scores, change_scores_between, embed_passages, embed_query, pointer_scores, resident, stats,
    unload, worker_mode)

__all__ = ["available", "change_scores", "change_scores_between", "embed_passages", "embed_query", "pointer_scores",
           "resident", "stats", "unload", "worker_mode"]
