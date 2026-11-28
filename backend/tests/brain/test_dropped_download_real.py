"""A real brain start whose model download is cut halfway through the biggest file.

Slow (it downloads and warms the real models, about 750 MB from a local server) and skipped unless
SYMBIKNOW_BRAIN_REAL=1. On a Mac it must run under the shared GPU lock:

    SYMBIKNOW_BRAIN_REAL=1 uv run python scripts/with_gpu_lock.py --owner <you> --dev --mem-gb 4 --max-seconds 900 -- \\
        uv run pytest backend/tests/brain/test_dropped_download_real.py -q -s
"""

import http.server
import os
import threading
import time
from functools import partial
from pathlib import Path

import pytest

from symbiknow.brain import launcher, models

from .test_models_fetch import DroppingHandler

REPO_MODELS = Path(__file__).resolve().parents[3] / "models/senses"
PORT = int(os.environ.get("SYMBIKNOW_BRAIN_REAL_PORT", "8820"))

pytestmark = pytest.mark.skipif(os.environ.get("SYMBIKNOW_BRAIN_REAL") != "1",
                                reason="slow: starts a real brain; set SYMBIKNOW_BRAIN_REAL=1")


def test_a_cut_download_resumes_and_the_brain_becomes_ready(tmp_path):
    biggest = max(models.sizes().items(), key=lambda item: item[1])[0]
    assert (REPO_MODELS / biggest).stat().st_size == models.sizes()[biggest] > 100_000_000, \
        "models/senses holds Git LFS pointers, not the real files (run git lfs pull)"
    DroppingHandler.requests, DroppingHandler.missing, DroppingHandler.honour_range = [], set(), True
    DroppingHandler.victim, DroppingHandler.drops = biggest, 1
    web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(DroppingHandler, directory=str(REPO_MODELS)))
    threading.Thread(target=web.serve_forever, daemon=True).start()
    seen = []
    brain = launcher.start(tmp_path / "data", port=PORT, timeout=None,
                           env={models.ENV_SOURCE: f"http://127.0.0.1:{web.server_port}/", "SYMBIKNOW_SENSES": "1"})  # the test suite turns senses off
    try:
        deadline = time.monotonic() + 600
        while time.monotonic() < deadline:
            body = brain.health()
            if body is not None:
                seen.append(body)
                if body["status"] in ("ready", "error"):
                    break
            time.sleep(0.2)
        final = seen[-1]
        victim_requests = [r for r in DroppingHandler.requests if r[0].lstrip("/") == biggest]
        print("final health:", final)
        print("requests for the big file:", victim_requests)
        print("statuses seen:", sorted({b["status"] for b in seen}))
        downloading = [b["progress"]["done_bytes"] for b in seen if b.get("phase") == "downloading_models"]
        assert downloading and max(downloading) > 0  # /health showed progress
        assert final["status"] == "ready", final
        assert victim_requests[0][1] is None and victim_requests[1][1].startswith("bytes=")  # cut, then Range
        assert not list((tmp_path / "data" / "models").rglob("*.part"))
        assert models.is_complete(tmp_path / "data" / "models" / "senses")
    finally:
        brain.stop()
        web.shutdown()
