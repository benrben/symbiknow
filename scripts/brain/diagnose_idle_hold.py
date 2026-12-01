#!/usr/bin/env python3
"""Load Eyes once, unload, then report what still holds RAM (Linux /proc smaps + referrers).

    SYMBIKNOW_SENSES_DIR=... SYMBIKNOW_SENSES_DEVICE=cpu \\
      uv run python scripts/brain/diagnose_idle_hold.py
"""

from __future__ import annotations

import gc
import json
import os
import sys
import time
from pathlib import Path


def rss_mb() -> float:
    try:
        import psutil

        return psutil.Process().memory_info().rss / (1024 ** 2)
    except Exception:
        return -1.0


def smaps_rollup() -> dict:
    path = Path(f"/proc/{os.getpid()}/smaps_rollup")
    if not path.exists():
        return {}
    out = {}
    for line in path.read_text().splitlines():
        if ":" not in line:
            continue
        key, raw = line.split(":", 1)
        parts = raw.split()
        if len(parts) >= 2 and parts[1] == "kB":
            out[key.strip()] = int(parts[0]) / 1024  # MiB
    return out


def main() -> int:
    os.environ.setdefault("SYMBIKNOW_SENSES_DEVICE", "cpu")
    os.environ.setdefault("SYMBIKNOW_SENSES_RESIDENT", "one")
    os.environ["SYMBIKNOW_SENSES_WORKER"] = "inline"  # measure the in-process hold

    from symbiknow import senses
    from symbiknow.senses import runtime

    report = {"steps": []}

    def snap(label: str, **extra):
        gc.collect()
        entry = {
            "label": label,
            "rss_mb": round(rss_mb(), 1),
            "loaded": senses.stats()["memory"]["loaded"],
            "smaps_mib": {k: round(v, 1) for k, v in smaps_rollup().items()},
            **extra,
        }
        report["steps"].append(entry)
        print(json.dumps(entry), flush=True)

    snap("start")
    vec = senses.embed_query("diagnose idle hold")
    snap("after_eyes", vector_dim=len(vec))
    dropped = senses.unload()
    snap("after_unload", dropped=dropped)

    # What still references torch modules / model-ish objects?
    torch = sys.modules.get("torch")
    st = sys.modules.get("sentence_transformers")
    referrers = {
        "torch_imported": torch is not None,
        "sentence_transformers_imported": st is not None,
        "models_dict_len": len(runtime._MODELS),
        "tokenizer_cache_info": None,
    }
    try:
        from symbiknow.embeddings import runtime as emb

        referrers["tokenizer_cache_info"] = emb._tokenizer.cache_info()._asdict()
        referrers["model_manager_note"] = "EyesRuntime.lease is separate; check via embedder if used"
    except Exception as exc:  # noqa: BLE001
        referrers["embeddings_error"] = str(exc)

    if torch is not None:
        referrers["torch_modules"] = sorted(m for m in sys.modules if m == "torch" or m.startswith("torch."))[:40]
        # oneDNN / thread hints
        referrers["torch_num_threads"] = torch.get_num_threads()
        try:
            referrers["mkldnn_enabled"] = bool(torch.backends.mkldnn.is_available() and torch.backends.mkldnn.enabled)
        except Exception as exc:  # noqa: BLE001
            referrers["mkldnn_error"] = str(exc)

    # Sample large anonymous objects still alive
    big = []
    for obj in gc.get_objects():
        try:
            size = sys.getsizeof(obj)
            if size < 8 * 1024 * 1024:
                continue
            big.append({"type": type(obj).__name__, "sizeof_mb": round(size / (1024 ** 2), 2)})
        except Exception:  # noqa: BLE001
            continue
    big.sort(key=lambda row: row["sizeof_mb"], reverse=True)
    referrers["large_gc_objects"] = big[:20]
    report["referrers"] = referrers
    print(json.dumps({"referrers": referrers}, indent=2), flush=True)

    # Second load/unload to see if the hold grows
    senses.embed_query("diagnose again")
    senses.unload()
    snap("after_second_unload")
    time.sleep(0.5)
    snap("idle_half_second")

    out = Path(os.environ.get("DIAGNOSE_OUT", "/tmp/diagnose_idle_hold.json"))
    out.write_text(json.dumps(report, indent=2) + "\n")
    print(f"wrote {out}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
