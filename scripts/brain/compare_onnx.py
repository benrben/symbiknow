#!/usr/bin/env python3
"""Parity harness: torch senses vs ONNX Runtime on the same preprocessed inputs.

Reads models from SYMBIKNOW_SENSES_DIR or models/senses; ONNX from {senses}/onnx/*.onnx.
Research: ORT CPU fp32 vs torch fp32 usually matches at ~1e-5; pointer occasionally shows
float noise up to ~2e-5 on max-abs while decisions still agree. Default abs tolerance is 2e-5
(min cosine >= 1 - 2e-5). Exits 0 when within tolerance and pointer/change decisions agree;
otherwise 1. Missing ONNX or torch models -> 2.
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
DEFAULT_SENSES = REPO / "models" / "senses"
ABS_TOL = 2e-5
COS_TOL = 1.0 - ABS_TOL
BATCH = 8
MAX_TOKENS = {"eyes": 640, "pointer": 640, "change": 256}
CHARS_PER_TOKEN = 3
MAX_GROUP = 256
SENSES = ("eyes", "pointer", "change")

_QUERY_WORD = re.compile(r"[a-z0-9]+")
_COMMON = frozenset(
    "the and for are was were what which when where who how does did with from that this into "
    "your you our has have not can".split()
)


def passage_text(filename, text) -> str:
    return f"title: {filename or 'none'} | text: {text}"


def token_groups(name: str, pairs) -> list[list[int]]:
    limit = MAX_TOKENS[name]
    budget = BATCH * limit

    def tokens(i: int) -> int:
        return min(limit, sum(len(part) for part in pairs[i]) // CHARS_PER_TOKEN + 8)

    groups: list[list[int]] = []
    current: list[int] = []
    for i in sorted(range(len(pairs)), key=tokens):
        if current and (tokens(i) * (len(current) + 1) > budget or len(current) == MAX_GROUP):
            groups.append(current)
            current = []
        current.append(i)
    if current:
        groups.append(current)
    return groups


def best_window(query: str, text: str, words: int = 128) -> str:
    tokens = text.split()
    if words <= 0 or len(tokens) <= words:
        return text
    wanted = {w for w in _QUERY_WORD.findall(query.lower()) if len(w) > 2 and w not in _COMMON}
    step = max(1, words // 2)
    best, best_found = 0, -1
    for start in range(0, len(tokens) - words + step, step):
        found = len(wanted & set(_QUERY_WORD.findall(" ".join(tokens[start : start + words]).lower())))
        if found > best_found:
            best, best_found = start, found
    return " ".join(tokens[best : best + words])


def senses_dir(explicit: Path | None) -> Path:
    return (explicit or Path(os.getenv("SYMBIKNOW_SENSES_DIR") or DEFAULT_SENSES)).resolve()


def onnx_dir(senses: Path) -> Path:
    return senses / "onnx"


def missing_onnx(onnx_root: Path, which: tuple[str, ...] = SENSES) -> list[str]:
    return [name for name in which if not (onnx_root / f"{name}.onnx").is_file()]


def missing_torch_models(senses: Path, which: tuple[str, ...] = SENSES) -> list[str]:
    return [name for name in which if not (senses / name).is_dir()]


def repo_passages(root: Path, limit: int) -> list[tuple[str, str]]:
    """Small fixed set from README/md (and a little .py) under the repo."""
    found: list[tuple[str, str, int]] = []
    for path in sorted(root.rglob("*")):
        if path.suffix not in {".md", ".py"}:
            continue
        if any(part in {".venv", "node_modules", "tests", "artifacts", ".git", "models"} for part in path.parts):
            continue
        try:
            text = path.read_text(errors="ignore")
        except OSError:
            continue
        if not (400 <= len(text) <= 80_000):
            continue
        name = str(path.relative_to(root)).replace("/", "__")
        found.append((name, text, len(text)))
    found.sort(key=lambda row: row[2])
    step = max(1, len(found) // max(limit, 1))
    rows = found[::step][:limit]
    if not rows:
        return []
    return [(name, text) for name, text, _ in rows]


def synthetic_passages() -> list[tuple[str, str]]:
    base = "The harbor tide gauge is checked every few days. " * 8
    rows = []
    for i in range(6):
        rows.append((f"synthetic_{i:02d}.md", base + f" marker {1000 + i} " + ("extra detail. " * (i + 1))))
    return rows


def build_workload(root: Path, limit: int) -> dict[str, object]:
    passages = synthetic_passages() + repo_passages(root, limit)
    if not passages:
        passages = synthetic_passages()
    passages = passages[: max(limit, 4)]

    query = "how often is the harbor tide gauge checked"
    eyes_inputs = [passage_text(f, t) for f, t in passages]
    pointer_pairs = [(query, passage_text(f, best_window(query, t, 128))) for f, t in passages]

    change_pairs: list[tuple[str, str]] = []
    filename = passages[0][0] if passages else "doc.md"
    for i, (_, text) in enumerate(passages[: min(8, len(passages))]):
        old = text[: min(1200, len(text))]
        new = old.replace("every few days", "twice daily", 1) if "every few days" in old else old + " (updated)"
        change_pairs.append((old, new))
    change_inputs = [(passage_text(filename, old), passage_text(filename, new)) for old, new in change_pairs]

    change_between: list[tuple[tuple[str, str], tuple[str, str]]] = []
    if len(passages) >= 2:
        for (fa, ta), (fb, tb) in zip(passages[:4], passages[1:5]):
            change_between.append(((fa, ta[:800]), (fb, tb[:800])))

    return {
        "eyes": eyes_inputs,
        "pointer": {"query": query, "passages": passages, "pairs": pointer_pairs},
        "change": {"filename": filename, "pairs": change_pairs, "inputs": change_inputs, "between": change_between},
    }


class OrtParityBackend:
    """ONNX Runtime path (no torch at import time)."""

    def __init__(self, senses: Path, threads: int = 4):
        import onnxruntime as ort
        from tokenizers import Tokenizer

        so = ort.SessionOptions()
        if threads:
            so.intra_op_num_threads = threads
        so.inter_op_num_threads = 1
        onnx_root = onnx_dir(senses)
        self.sessions: dict[str, ort.InferenceSession] = {}
        self.tokenizers: dict[str, Tokenizer] = {}
        for name in SENSES:
            self.sessions[name] = ort.InferenceSession(
                str(onnx_root / f"{name}.onnx"), so, providers=["CPUExecutionProvider"]
            )
            tok = Tokenizer.from_file(str(senses / name / "tokenizer.json"))
            tok.enable_truncation(max_length=MAX_TOKENS[name])
            pad_id = 0 if name == "eyes" else 50283
            pad_tok = "<|endoftext|>" if name == "eyes" else "[PAD]"
            tok.enable_padding(pad_id=pad_id, pad_token=pad_tok)
            self.tokenizers[name] = tok

    def _run(self, name: str, encs) -> np.ndarray:
        ids = np.array([e.ids for e in encs], dtype=np.int64)
        mask = np.array([e.attention_mask for e in encs], dtype=np.int64)
        return self.sessions[name].run(None, {"input_ids": ids, "attention_mask": mask})[0]

    def encode(self, texts: list[str]) -> np.ndarray:
        texts = list(texts)
        out: list[np.ndarray | None] = [None] * len(texts)
        order = sorted(range(len(texts)), key=lambda i: -len(texts[i]))
        for k in range(0, len(order), BATCH):
            idx = order[k : k + BATCH]
            vectors = self._run("eyes", self.tokenizers["eyes"].encode_batch([texts[i] for i in idx]))
            vectors = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
            for i, row in zip(idx, vectors, strict=True):
                out[i] = row
        return np.asarray(out, dtype=np.float32)

    def score(self, name: str, pairs: list[tuple[str, str]]) -> list[float]:
        values = [0.0] * len(pairs)
        for group in token_groups(name, pairs):
            logits = self._run(name, self.tokenizers[name].encode_batch([pairs[i] for i in group]))
            for i, value in zip(group, logits.reshape(-1), strict=True):
                values[i] = float(value)
        return values


class TorchParityBackend:
    """Torch SentenceTransformer / CrossEncoder with the same batching as OrtParityBackend."""

    def __init__(self, senses: Path, threads: int = 4):
        import torch
        from sentence_transformers import CrossEncoder, SentenceTransformer

        if threads:
            torch.set_num_threads(threads)
        kw = {"dtype": torch.float32}
        self.torch = torch
        self.models: dict[str, object] = {}
        eyes = SentenceTransformer(
            str(senses / "eyes"), device="cpu", trust_remote_code=True, model_kwargs=kw
        )
        eyes.max_seq_length = MAX_TOKENS["eyes"]
        self.models["eyes"] = eyes
        for name in ("pointer", "change"):
            self.models[name] = CrossEncoder(
                str(senses / name), device="cpu", max_length=MAX_TOKENS[name], model_kwargs=kw
            )

    def encode(self, texts: list[str]) -> np.ndarray:
        eyes = self.models["eyes"]
        return np.asarray(
            eyes.encode(
                list(texts),
                batch_size=BATCH,
                normalize_embeddings=True,
                convert_to_numpy=True,
                show_progress_bar=False,
            ),
            dtype=np.float32,
        )

    def score(self, name: str, pairs: list[tuple[str, str]]) -> list[float]:
        model = self.models[name]
        values = [0.0] * len(pairs)
        for group in token_groups(name, pairs):
            scores = model.predict(
                [pairs[i] for i in group],
                batch_size=len(group),
                activation_fn=self.torch.nn.Identity(),
                show_progress_bar=False,
            )
            for i, value in zip(group, scores, strict=True):
                values[i] = float(value)
        return values


def eyes_metrics(torch_vectors: np.ndarray, other_vectors: np.ndarray) -> dict[str, float]:
    diff = np.abs(torch_vectors.astype(np.float64) - other_vectors.astype(np.float64))
    dots = np.sum(torch_vectors * other_vectors, axis=1)
    norms = np.linalg.norm(torch_vectors, axis=1) * np.linalg.norm(other_vectors, axis=1)
    cos = dots / np.maximum(norms, 1e-12)
    return {"max_abs": float(diff.max()) if diff.size else 0.0, "min_cosine": float(cos.min()) if cos.size else 1.0}


def cross_metrics(torch_scores: list[float], other_scores: list[float]) -> dict[str, object]:
    ta = np.asarray(torch_scores, dtype=np.float64)
    oa = np.asarray(other_scores, dtype=np.float64)
    max_abs = float(np.abs(ta - oa).max()) if ta.size else 0.0
    agree = bool(np.all((ta > 0) == (oa > 0))) if ta.size else True
    return {"max_abs": max_abs, "decisions_match": agree}


def metrics_ok(eyes: dict[str, float], pointer: dict[str, object], change: dict[str, object]) -> bool:
    eyes_ok = eyes["max_abs"] <= ABS_TOL or eyes["min_cosine"] >= COS_TOL
    pointer_ok = pointer["max_abs"] <= ABS_TOL and pointer["decisions_match"]
    change_ok = change["max_abs"] <= ABS_TOL and change["decisions_match"]
    return eyes_ok and pointer_ok and change_ok


def print_table(rows: list[tuple[str, str, str, str, str]]) -> None:
    headers = ("sense", "metric", "value", "limit", "pass")
    widths = [max(len(headers[i]), max((len(r[i]) for r in rows), default=0)) for i in range(5)]
    line = "  ".join(h.ljust(widths[i]) for i, h in enumerate(headers))
    print(line)
    print("  ".join("-" * widths[i] for i in range(5)))
    for row in rows:
        print("  ".join(row[i].ljust(widths[i]) for i in range(5)))


def run_compare(workload: dict[str, object], torch_be: TorchParityBackend, other_be: object, other_label: str) -> int:
    eyes_t = torch_be.encode(workload["eyes"])  # type: ignore[arg-type]
    eyes_o = other_be.encode(workload["eyes"])  # type: ignore[arg-type]
    em = eyes_metrics(eyes_t, eyes_o)

    pointer_wl = workload["pointer"]  # type: ignore[assignment]
    pt = torch_be.score("pointer", pointer_wl["pairs"])  # type: ignore[index]
    po = other_be.score("pointer", pointer_wl["pairs"])  # type: ignore[index]
    pm = cross_metrics(pt, po)

    change_wl = workload["change"]  # type: ignore[assignment]
    ct = torch_be.score("change", change_wl["inputs"])  # type: ignore[index]
    co = other_be.score("change", change_wl["inputs"])  # type: ignore[index]
    cm = cross_metrics(ct, co)

    ok = metrics_ok(em, pm, cm)
    table = [
        ("eyes", "max_abs", f"{em['max_abs']:.2e}", f"<={ABS_TOL:.0e}", "yes" if em["max_abs"] <= ABS_TOL else "no"),
        (
            "eyes",
            "min_cosine",
            f"{em['min_cosine']:.8f}",
            f">={COS_TOL:.8f}",
            "yes" if em["min_cosine"] >= COS_TOL else "no",
        ),
        (
            "pointer",
            "max_abs",
            f"{pm['max_abs']:.2e}",
            f"<={ABS_TOL:.0e}",
            "yes" if pm["max_abs"] <= ABS_TOL else "no",
        ),
        (
            "pointer",
            "decisions",
            f"torch={sum(s > 0 for s in pt)} {other_label}={sum(s > 0 for s in po)}",
            "match",
            "yes" if pm["decisions_match"] else "no",
        ),
        (
            "change",
            "max_abs",
            f"{cm['max_abs']:.2e}",
            f"<={ABS_TOL:.0e}",
            "yes" if cm["max_abs"] <= ABS_TOL else "no",
        ),
        (
            "change",
            "decisions",
            f"torch={sum(s > 0 for s in ct)} {other_label}={sum(s > 0 for s in co)}",
            "match",
            "yes" if cm["decisions_match"] else "no",
        ),
    ]
    print(f"\nParity: torch vs {other_label}  (tolerance abs {ABS_TOL:.0e}, cosine {COS_TOL:.8f})")
    print_table(table)
    print(f"\n{'PASS' if ok else 'FAIL'}")
    return 0 if ok else 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--senses-dir", type=Path, default=None)
    parser.add_argument("--repo", type=Path, default=REPO, help="Repo root for README/md workload sampling")
    parser.add_argument("--limit", type=int, default=12, help="Max repo passages (plus synthetic)")
    parser.add_argument("--threads", type=int, default=4)
    args = parser.parse_args()

    senses = senses_dir(args.senses_dir)
    missing_models = missing_torch_models(senses)
    if missing_models:
        print(f"SKIP: torch models missing under {senses}: {', '.join(missing_models)}", file=sys.stderr)
        return 2

    onnx_root = onnx_dir(senses)
    missing = missing_onnx(onnx_root)
    if missing:
        print(f"SKIP: ONNX missing under {onnx_root}: {', '.join(missing)}", file=sys.stderr)
        return 2

    workload = build_workload(args.repo.resolve(), args.limit)
    print(
        f"Workload: eyes={len(workload['eyes'])}, "
        f"pointer={len(workload['pointer']['pairs'])}, "  # type: ignore[index]
        f"change={len(workload['change']['inputs'])}"  # type: ignore[index]
    )

    torch_be = TorchParityBackend(senses, threads=args.threads)
    ort_be = OrtParityBackend(senses, threads=args.threads)
    return run_compare(workload, torch_be, ort_be, "onnxruntime")


if __name__ == "__main__":
    raise SystemExit(main())