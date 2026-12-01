#!/usr/bin/env python3
"""Start a throwaway brain, index one file, search, wait for idle, print process-tree RSS."""

from __future__ import annotations

import asyncio
import base64
import json
import os
import signal
import subprocess
import time
import uuid
import urllib.request
from pathlib import Path

import httpx2
import psutil
from mcp import Client
from mcp.client.streamable_http import streamable_http_client


def snap(label: str, pid: int) -> dict:
    rows = []
    root = psutil.Process(pid)
    for p in [root, *root.children(recursive=True)]:
        if not p.is_running():
            continue
        rows.append({"pid": p.pid, "rss": round(p.memory_info().rss / 1024**2, 1),
                     "cmd": " ".join(p.cmdline()[:6])})
    maps = Path(f"/proc/{pid}/maps").read_text(errors="ignore") if Path(f"/proc/{pid}/maps").exists() else ""
    out = {"label": label, "total": round(sum(r["rss"] for r in rows), 1),
           "torch_in_parent": "libtorch" in maps, "rows": rows}
    print(json.dumps(out), flush=True)
    return out


async def mcp_work(port: int, token: str, pid: int):
    http = httpx2.AsyncClient(headers={"Authorization": f"Bearer {token}"}, timeout=180)
    async with Client(streamable_http_client(f"http://127.0.0.1:{port}/mcp", http_client=http)) as client:
        text = "# hello\n\nThe harbor tide gauge is checked every 3 days by the north crew.\n"
        await client.call_tool(
            "upload_folder",
            {
                "folder": "Bench",
                "request_id": str(uuid.uuid4()),
                "wait_seconds": 120,
                "files": [{"relative_path": "a.md",
                           "content_base64": base64.b64encode(text.encode()).decode()}],
            },
        )
        for _ in range(90):
            page = await client.call_tool("list_documents", {"limit": 10})
            docs = (page.structured_content or {}).get("documents") or []
            if docs and all(d.get("searchable") for d in docs):
                break
            await asyncio.sleep(1)
        snap("after_index", pid)
        await client.call_tool(
            "search",
            {"query": "harbor tide gauge checked", "mode": "hybrid", "limit": 5, "wait_seconds": 30},
        )
        snap("after_search", pid)


def main() -> int:
    work = Path(os.environ.get("MEASURE_DIR", "/tmp/lean-rss"))
    if work.exists():
        import shutil

        shutil.rmtree(work)
    data = work / "data"
    data.mkdir(parents=True)
    token_path = work / "token"
    port = int(os.environ.get("MEASURE_PORT", "8813"))
    idle = float(os.environ.get("MEASURE_IDLE", "20"))
    env = os.environ.copy()
    env.setdefault("SYMBIKNOW_BRAIN_MODELS_SOURCE", "/models/senses")
    env.setdefault("SYMBIKNOW_SENSES_DEVICE", "cpu")
    env.setdefault("SYMBIKNOW_SENSES_RESIDENT", "one")
    env.setdefault("SYMBIKNOW_SENSES_IDLE_SECONDS", "15")
    env.setdefault("SYMBIKNOW_SENSES_WORKER", "auto")
    import shutil
    import sys

    brain = shutil.which("symbiknow-brain") or str(Path(sys.executable).with_name("symbiknow-brain"))
    log = open(work / "log", "wb")
    proc = subprocess.Popen(
        [brain, "serve", "--data-dir", str(data), "--port", str(port),
         "--admin-token-file", str(token_path)],
        env=env, stdout=log, stderr=subprocess.STDOUT,
    )
    try:
        for _ in range(600):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=1) as reply:
                    if json.loads(reply.read()).get("status") == "ready":
                        break
            except Exception:
                pass
            else:
                # HTTP up but still loading models / warming up
                pass
            time.sleep(0.2)
        else:
            raise TimeoutError("brain never ready")
        snap("ready", proc.pid)
        asyncio.run(mcp_work(port, token_path.read_text().strip(), proc.pid))
        print(f"sleep {idle}", flush=True)
        time.sleep(idle)
        snap("after_idle", proc.pid)
    finally:
        try:
            os.kill(proc.pid, signal.SIGTERM)
            proc.wait(timeout=60)
        except Exception:
            proc.kill()
            proc.wait(timeout=10)
        log.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
