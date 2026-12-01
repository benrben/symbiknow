"""Export the three senses to ONNX (fp32). Run with the torch venv: .venv/bin/python export_onnx.py"""
import os, sys, time, torch
from sentence_transformers import CrossEncoder, SentenceTransformer
torch.set_num_threads(4)
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f"{HERE}/onnx", exist_ok=True)

class Wrap(torch.nn.Module):
    def __init__(self, mods, out_key):
        super().__init__(); self.mods = torch.nn.ModuleList(mods); self.out_key = out_key
    def forward(self, input_ids, attention_mask):
        f = {"input_ids": input_ids, "attention_mask": attention_mask}
        for m in self.mods:
            f = m(f)
        return f[self.out_key]

def export(name, model, out_key, mods, max_len, dummy_text):
    tok = model.tokenizer
    enc = tok(dummy_text, padding=True, truncation=True, max_length=max_len, return_tensors="pt")
    w = Wrap(mods, out_key).eval()
    ids, mask = enc["input_ids"], enc["attention_mask"]
    with torch.no_grad():
        ref = w(ids, mask)
    path = f"{HERE}/onnx/{name}.onnx"
    t = time.time()
    with torch.no_grad():
        torch.onnx.export(w, (ids, mask), path, input_names=["input_ids", "attention_mask"], output_names=["out"],
                          dynamic_axes={"input_ids": {0: "b", 1: "s"}, "attention_mask": {0: "b", 1: "s"}, "out": {0: "b"}},
                          opset_version=17, dynamo=False)
    print(name, "exported", round(time.time() - t, 1), "s", os.path.getsize(path) / 1e6, "MB; ref", ref.flatten()[:3])

which = sys.argv[1:] or ["eyes", "pointer", "change"]
if "eyes" in which:
    m = SentenceTransformer(f"{HERE}/senses/eyes", device="cpu", trust_remote_code=True, model_kwargs={"dtype": torch.float32})
    m.max_seq_length = 640
    export("eyes", m, "sentence_embedding", list(m), 640, ["title: a | text: hello world", "title: b | text: a much longer text " * 20])
if "pointer" in which:
    m = CrossEncoder(f"{HERE}/senses/pointer", device="cpu", max_length=640, model_kwargs={"dtype": torch.float32})
    export("pointer", m, "scores", list(m), 640, ["query one", "a much longer text " * 20])
if "change" in which:
    m = CrossEncoder(f"{HERE}/senses/change", device="cpu", max_length=256, model_kwargs={"dtype": torch.float32})
    export("change", m, "scores", list(m), 256, ["title: a | text: old", "title: b | text: a much longer text " * 20])
