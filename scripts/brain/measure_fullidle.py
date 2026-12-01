#!/usr/bin/env python3
"""Index N sample files, search once, wait for idle, print process-tree RSS."""

from __future__ import annotations

import asyncio
import base64
import json
import os
import signal
import subprocess
import sys
import time
import uuid
import urllib.request
from pathlib import Path

import httpx2
import psutil
import shutil
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from scripts.brain import bench  # noqa: E402


def snap(label: str, pid: int) -> None:
    rows = []
    root = psutil.Process(pid)
    for p in [root, *root.children(recursive=True)]:
        if p.is_running():
            rows.append({"pid": p.pid, "rss": round(p.memory_info().rss / 1024**2, 1),
                         "cmd": " ".join(p.cmdline()[:5])})
    maps = Path(f"/proc/{pid}/maps").read_text(errors="ignore") if Path(f"/proc/{pid}/maps").exists() else ""
    print(json.dumps({
        "label": label,
        "total": round(sum(r["rss"] for r in rows), 1),
        "torch_map": "libtorch" in maps,
        "rows": rows,
    }), flush=True)


async def work(port: int, token: str, pid: int, n: int) -> None:
    files = bench.sample_library()[:n]
    http = httpx2.AsyncClient(headers={"Authorization": f"Bearer {token}"}, timeout=180)
    async with Client(streamable_http_client(f"http://127.0.0.1:{port}/mcp", http_client=http)) as client:
        for start in range(0, len(files), 5):
            batch = files[start:start + 5]
            await client.call_tool(
                "upload_folder",
                {
                    "folder": "Bench",
                    "request_id": str(uuid.uuid4()),
                    "wait_seconds": 180,
                    "files": [
                        {"relative_path": name, "content_base64": base64.b64encode(text.encode()).decode()}
                        for name, text, _ in batch
                    ],
                },
            )
        for _ in range(180):
            page = await client.call_tool("list_documents", {"limit": 50})
            docs = (page.structured_content or {}).get("documents") or []
            if len(docs) >= len(files) and all(d.get("searchable") for d in docs):
                break
            await asyncio.sleep(1)
        snap("after_index", pid)
        await client.call_tool(
            "search",
            {"query": files[0][2], "mode": "hybrid", "limit": 10, "wait_seconds": 30},
        )
        snap("after_search", pid)


def main() -> int:
    workdir = Path(os.environ.get("MEASURE_DIR", "/tmp/lean-fullidle"))
    shutil.rmtree(workdir, ignore_errors=True)
    data = workdir / "data"
    data.mkdir(parents=True)
    token_path = workdir / "token"
    port = int(os.environ.get("MEASURE_PORT", "8818"))
    idle = float(os.environ.get("MEASURE_IDLE", "35"))
    n = int(os.environ.get("MEASURE_FILES", "10"))
    env = os.environ.copy()
    brain = shutil.which("symbiknow-brain") or str(Path(sys.executable).with_name("symbiknow-brain"))
    log = open(workdir / "log", "wb")
    proc = subprocess.Popen(
        [brain, "serve", "--data-dir", str(data), "--port", str(port), "--admin-token-file", str(token_path)],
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
            time.sleep(0.2)
        else:
            raise TimeoutError("brain never ready")
        snap("ready", proc.pid)
        asyncio.run(work(port, token_path.read_text().strip(), proc.pid, n))
        print(f"sleep {idle}", flush=True)
        time.sleep(idle)
        snap("after_idle", proc.pid)
        smaps = Path(f"/proc/{proc.pid}/smaps_rollup")
        if smaps.exists():
            print({
                line.split(":")[0]: line.split(":")[1].strip()
                for line in smaps.read_text().splitlines()
                if line.split(":")[0] in {"Rss", "Private_Dirty", "Anonymous", "Pss", "Pss_File", "Pss_Anon"}
            }, flush=True)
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
