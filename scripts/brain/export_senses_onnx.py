"""Export eyes/pointer/change to ONNX (fp32). Same recipe as research/brain-onnx/export_onnx.py.

Writes models/senses/onnx/{eyes,pointer,change}.onnx. Needs torch + onnx in the venv.
"""

from __future__ import annotations

import argparse
import os
import time
from pathlib import Path

import torch
from sentence_transformers import CrossEncoder, SentenceTransformer

REPO = Path(__file__).resolve().parents[2]
DEFAULT_SENSES = REPO / "models" / "senses"
MAX_TOKENS = {"eyes": 640, "pointer": 640, "change": 256}


class Wrap(torch.nn.Module):
    def __init__(self, mods, out_key):
        super().__init__()
        self.mods = torch.nn.ModuleList(mods)
        self.out_key = out_key

    def forward(self, input_ids, attention_mask):
        features = {"input_ids": input_ids, "attention_mask": attention_mask}
        for module in self.mods:
            features = module(features)
        return features[self.out_key]


def export(name: str, model, out_key: str, mods, max_len: int, dummy_text: list[str], out_dir: Path) -> None:
    tok = model.tokenizer
    enc = tok(dummy_text, padding=True, truncation=True, max_length=max_len, return_tensors="pt")
    wrapped = Wrap(mods, out_key).eval()
    ids, mask = enc["input_ids"], enc["attention_mask"]
    with torch.no_grad():
        ref = wrapped(ids, mask)
    path = out_dir / f"{name}.onnx"
    started = time.time()
    with torch.no_grad():
        torch.onnx.export(
            wrapped,
            (ids, mask),
            str(path),
            input_names=["input_ids", "attention_mask"],
            output_names=["out"],
            dynamic_axes={
                "input_ids": {0: "b", 1: "s"},
                "attention_mask": {0: "b", 1: "s"},
                "out": {0: "b"},
            },
            opset_version=17,
            dynamo=False,
        )
    print(
        name,
        "exported",
        round(time.time() - started, 1),
        "s",
        round(path.stat().st_size / 1e6, 1),
        "MB; ref",
        ref.detach().float().flatten()[:3].tolist(),
        "->",
        path,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--senses-dir", type=Path, default=Path(os.getenv("SYMBIKNOW_SENSES_DIR") or DEFAULT_SENSES))
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("which", nargs="*", default=["eyes", "pointer", "change"])
    args = parser.parse_args()
    senses = args.senses_dir.resolve()
    out_dir = (args.out_dir or senses / "onnx").resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    torch.set_num_threads(4)

    which = args.which
    if "eyes" in which:
        model = SentenceTransformer(
            str(senses / "eyes"),
            device="cpu",
            trust_remote_code=True,
            model_kwargs={"dtype": torch.float32},
        )
        model.max_seq_length = MAX_TOKENS["eyes"]
        export(
            "eyes",
            model,
            "sentence_embedding",
            list(model),
            MAX_TOKENS["eyes"],
            ["title: a | text: hello world", "title: b | text: a much longer text " * 20],
            out_dir,
        )
    if "pointer" in which:
        model = CrossEncoder(
            str(senses / "pointer"),
            device="cpu",
            max_length=MAX_TOKENS["pointer"],
            model_kwargs={"dtype": torch.float32},
        )
        export(
            "pointer",
            model,
            "scores",
            list(model),
            MAX_TOKENS["pointer"],
            ["query one", "a much longer text " * 20],
            out_dir,
        )
    if "change" in which:
        model = CrossEncoder(
            str(senses / "change"),
            device="cpu",
            max_length=MAX_TOKENS["change"],
            model_kwargs={"dtype": torch.float32},
        )
        export(
            "change",
            model,
            "scores",
            list(model),
            MAX_TOKENS["change"],
            ["title: a | text: old", "title: b | text: a much longer text " * 20],
            out_dir,
        )
    # Dynamic int8 for pointer/change: ~2× faster ORT Ask on Linux ARM; eyes stay fp32 (index drift).
    for name in which:
        if name not in ("pointer", "change"):
            continue
        src = out_dir / f"{name}.onnx"
        dst = out_dir / f"{name}.int8.onnx"
        if not src.is_file():
            continue
        from onnxruntime.quantization import QuantType, quantize_dynamic

        started = time.time()
        quantize_dynamic(str(src), str(dst), weight_type=QuantType.QInt8, per_channel=True)
        print(
            name,
            "int8",
            round(time.time() - started, 1),
            "s",
            round(dst.stat().st_size / 1e6, 1),
            "MB ->",
            dst,
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
