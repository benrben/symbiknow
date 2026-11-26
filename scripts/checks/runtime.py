"""Real Eyes text search vectors and optional live Jev probes. No substitutes."""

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
from symbiknow.ai.jev import judge_matches  # noqa: E402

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
report["jev"] = judge_matches(
    "What is France's capital?",
    [
        {
            "document_id": "runtime-probe",
            "version": "v1",
            "evidence": [
                {
                    "evidence_id": "runtime-probe:v1:0",
                    "text": "France's capital is Paris.",
                    "basis": "text",
                }
            ],
        }
    ],
)
print(json.dumps(report, indent=2))
if report["jev"]["status"] != "evaluated":
    print("Live Jev check incomplete; set TYPESAFE_API_KEY in .env.", file=sys.stderr)
