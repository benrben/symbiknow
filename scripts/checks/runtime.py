"""Real Eyes text search vectors and a real Pointer answer score. No substitutes."""

import json
import os
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
os.environ.setdefault("HF_HOME", str(Path("data/models").resolve()))

from symbiknow.embeddings.runtime import get_embedder  # noqa: E402
from symbiknow import senses  # noqa: E402

started = time.perf_counter()
embedder = get_embedder()
query = embedder.embed_query("What is the capital of France?")
document = embedder.embed_documents(["France's capital is Paris."], "France")[0]
unrelated = embedder.embed_documents(["The recipe needs two eggs and flour."], "Baking")[0]
report = {
    "model": embedder.model_id,
    "dimension": len(query),
    "text_similarity": float(sum(a * b for a, b in zip(query, document))),
    "unrelated_similarity": float(sum(a * b for a, b in zip(query, unrelated))),
    "elapsed_seconds": time.perf_counter() - started,
}
report["answer_ranks_first"] = report["text_similarity"] > report["unrelated_similarity"]
report["pointer"] = dict(zip(("answer", "unrelated"), senses.pointer_scores(
    "What is France's capital?",
    [("France.txt", "France's capital is Paris."), ("Baking.txt", "The recipe needs two eggs and flour.")])))
print(json.dumps(report, indent=2))
if report["pointer"]["answer"] <= report["pointer"]["unrelated"]:
    print("Pointer did not rank the answering passage first.", file=sys.stderr)
