"""Shared pieces. NO torch import at module level (the ONNX processes must not load torch)."""
import json, os, re, time, resource
import numpy as np, psutil

HERE = os.path.dirname(os.path.abspath(__file__))
MAX_TOKENS = {"eyes": 640, "pointer": 640, "change": 256}
BATCH = 8
GROUPB = None  # token budget for cross-encoder groups = GROUPB * max_tokens (default BATCH)
CHARS_PER_TOKEN = 3
MAX_GROUP = 256

def rss_mb():
    return psutil.Process().memory_info().rss / 1e6

def peak_mb():  # macOS: bytes
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6

# --- copied from symbiknow/senses/runtime.py (read-only reference) ---
def passage_text(filename, text):
    return f"title: {filename or 'none'} | text: {text}"

def token_groups(name, pairs):
    limit = MAX_TOKENS[name]; budget = (GROUPB or BATCH) * limit
    def tokens(i):
        return min(limit, sum(len(part) for part in pairs[i]) // CHARS_PER_TOKEN + 8)
    groups, current = [], []
    for i in sorted(range(len(pairs)), key=tokens):
        if current and (tokens(i) * (len(current) + 1) > budget or len(current) == MAX_GROUP):
            groups.append(current); current = []
        current.append(i)
    if current: groups.append(current)
    return groups

_QUERY_WORD = re.compile(r"[a-z0-9]+")
_COMMON = frozenset("the and for are was were what which when where who how does did with from that this into your you our has have not can".split())
def best_window(query, text, words=128):
    tokens = text.split()
    if words <= 0 or len(tokens) <= words: return text
    wanted = {w for w in _QUERY_WORD.findall(query.lower()) if len(w) > 2 and w not in _COMMON}
    step = max(1, words // 2); best, best_found = 0, -1
    for start in range(0, len(tokens) - words + step, step):
        found = len(wanted & set(_QUERY_WORD.findall(" ".join(tokens[start:start + words]).lower())))
        if found > best_found: best, best_found = start, found
    return " ".join(tokens[best:best + words])

# --- data ---
def load_data():
    p = json.load(open(f"{HERE}/data_passages.json"))
    q = json.load(open(f"{HERE}/data_questions.json"))
    c = json.load(open(f"{HERE}/data_change_pairs.json"))
    return p, q, c

def eyes_inputs(passages):
    return [passage_text(x["file"], x["text"]) for x in passages]

def pointer_pairs(query, passages):
    return [(query, passage_text(x["file"], best_window(query, x["text"], 128))) for x in passages]

def change_inputs(pairs):
    return [(passage_text(x["file"], x["old"]), passage_text(x["file"], x["new"])) for x in pairs]

def workloads(passages, questions, change_pairs):
    import random
    rnd = random.Random(1)
    wp = rnd.sample(passages, 200)
    eyes = eyes_inputs(wp)
    pp = []
    for i in range(40):
        q = questions[i % len(questions)][1]
        pp += pointer_pairs(q, [rnd.choice(passages)])
    ch = change_inputs(change_pairs)
    return {"eyes": eyes, "pointer": pp, "change": ch}

# --- backends: encode(texts)->np.float32 unit vectors ; score(name, pairs)->list ---
class TorchBackend:
    def __init__(self, models, threads, dtype):
        import torch
        from sentence_transformers import SentenceTransformer, CrossEncoder
        self.torch = torch
        if threads: torch.set_num_threads(threads)
        kw = {"dtype": getattr(torch, dtype)}
        self.m = {}
        for n in models:
            path = f"{HERE}/senses/{n}"
            if n == "eyes":
                m = SentenceTransformer(path, device="cpu", trust_remote_code=True, model_kwargs=kw)
                m.max_seq_length = MAX_TOKENS[n]
            else:
                m = CrossEncoder(path, device="cpu", max_length=MAX_TOKENS[n], model_kwargs=kw)
            self.m[n] = m
    def encode(self, texts):
        return np.asarray(self.m["eyes"].encode(list(texts), batch_size=BATCH, normalize_embeddings=True,
                          convert_to_numpy=True, show_progress_bar=False), dtype=np.float32)
    def score(self, name, pairs):
        values = [0.0] * len(pairs)
        for g in token_groups(name, pairs):
            s = self.m[name].predict([pairs[i] for i in g], batch_size=len(g),
                                     activation_fn=self.torch.nn.Identity(), show_progress_bar=False)
            for i, v in zip(g, s): values[i] = float(v)
        return values

class OrtBackend:
    def __init__(self, models, threads, onnx_dir, arena=True, extra=None):
        import onnxruntime as ort
        from tokenizers import Tokenizer
        so = ort.SessionOptions()
        if threads: so.intra_op_num_threads = threads
        so.inter_op_num_threads = 1
        if not arena:
            so.enable_cpu_mem_arena = False; so.enable_mem_pattern = False
        for k, v in (extra or {}).items(): so.add_session_config_entry(k, v)
        self.s, self.t = {}, {}
        for n in models:
            self.s[n] = ort.InferenceSession(f"{HERE}/{onnx_dir}/{n}.onnx", so, providers=["CPUExecutionProvider"])
            t = Tokenizer.from_file(f"{HERE}/senses/{n}/tokenizer.json")
            t.enable_truncation(max_length=MAX_TOKENS[n])
            pad_id = 0 if n == "eyes" else 50283
            pad_tok = "<|endoftext|>" if n == "eyes" else "[PAD]"
            t.enable_padding(pad_id=pad_id, pad_token=pad_tok)
            self.t[n] = t
    def _run(self, n, encs):
        ids = np.array([e.ids for e in encs], dtype=np.int64)
        mask = np.array([e.attention_mask for e in encs], dtype=np.int64)
        return self.s[n].run(None, {"input_ids": ids, "attention_mask": mask})[0]
    def encode(self, texts):
        texts = list(texts); out = [None] * len(texts)
        order = sorted(range(len(texts)), key=lambda i: -len(texts[i]))  # like sentence-transformers: longest first
        for k in range(0, len(order), BATCH):
            idx = order[k:k + BATCH]
            v = self._run("eyes", self.t["eyes"].encode_batch([texts[i] for i in idx]))
            v = v / np.linalg.norm(v, axis=1, keepdims=True)
            for i, row in zip(idx, v): out[i] = row
        return np.asarray(out, dtype=np.float32)
    def score(self, name, pairs):
        values = [0.0] * len(pairs)
        for g in token_groups(name, pairs):
            v = self._run(name, self.t[name].encode_batch([pairs[i] for i in g]))
            for i, x in zip(g, v.reshape(-1)): values[i] = float(x)
        return values

def run_workload(be, models, wl):
    t = {}
    for n in models:
        s = time.perf_counter()
        if n == "eyes": be.encode(wl["eyes"])
        else: be.score(n, wl[n])
        t[n] = round(time.perf_counter() - s, 3)
    return t
