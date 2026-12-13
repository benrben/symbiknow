#!/usr/bin/env python3
"""Measure the Rust server over MCP stdio: cold start, bulk upload, search latency, peak RSS.

Uses a throwaway data dir and this repo's own text files as the corpus. Never touches data/.
"""
import base64
import json
import os
import resource
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BIN = ROOT / "server/target/release/symbiknow"
SUFFIXES = {".py", ".md", ".ts", ".tsx", ".rs", ".toml", ".json", ".css", ".sh"}
SKIP = {"node_modules", ".venv", "target", ".git", "data", ".uv-cache", "artifacts", ".python", "dist"}


def corpus(limit):
    out = []
    for path in sorted(ROOT.rglob("*")):
        rel = path.relative_to(ROOT).parts
        if any(part in SKIP or part.startswith(".") for part in rel) or path.suffix not in SUFFIXES or not path.is_file():
            continue
        if path.stat().st_size > 512 * 1024:
            continue
        out.append(path)
        if len(out) >= limit:
            break
    return out


class Client:
    def __init__(self, data_dir):
        self.proc = subprocess.Popen([str(BIN), "stdio", "--data-dir", data_dir], stdin=subprocess.PIPE,
                                     stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, bufsize=1)
        self.next_id = 0

    def call(self, method, params=None):
        self.next_id += 1
        self.proc.stdin.write(json.dumps({"jsonrpc": "2.0", "id": self.next_id, "method": method,
                                          "params": params or {}}) + "\n")
        self.proc.stdin.flush()
        return json.loads(self.proc.stdout.readline())

    def tool(self, name, **arguments):
        result = self.call("tools/call", {"name": name, "arguments": arguments})["result"]
        if result.get("isError"):
            raise RuntimeError(result["content"][0]["text"])
        return result["structuredContent"]

    def close(self):
        self.proc.stdin.close()
        self.proc.wait(timeout=10)


def pct(values, p):
    values = sorted(values)
    return values[min(len(values) - 1, int(round(p / 100 * (len(values) - 1))))]


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    files = corpus(limit)
    total_bytes = sum(f.stat().st_size for f in files)
    with tempfile.TemporaryDirectory() as data_dir:
        t0 = time.perf_counter()
        client = Client(data_dir)
        client.call("initialize", {})
        cold_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        for f in files:
            rel_dir = f.parent.relative_to(ROOT).as_posix()
            folder = "root" if rel_dir in ("", ".") else rel_dir.replace("/", " / ")
            client.tool("upload", filename=f.name, folder=folder,
                        content_base64=base64.b64encode(f.read_bytes()).decode())
        upload_s = time.perf_counter() - t0

        queries = [
            ("expected_version", False), ("ApplicationContext", False), ("INDEX_LOCK", False),
            ("brain_mode", False), ("useSyncExternalStore", False), ("not_found", False),
            (r"def \w+_lock", True), (r"deploy(ment)?\s+time", True), ("עברית", False), ("zzz_no_hit_zzz", False),
        ]
        rows = []
        for q, regex in queries:
            times = []
            for _ in range(20):
                t0 = time.perf_counter()
                res = client.tool("search", query=q, regex=regex, limit=20)
                times.append((time.perf_counter() - t0) * 1000)
            rows.append((q, len(res["matches"]), res["total_matches"], pct(times, 50), pct(times, 95)))
        client.close()

        rss_kb = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
        rss_mb = rss_kb / (1024 * 1024) if sys.platform == "darwin" else rss_kb / 1024
        disk = sum(p.stat().st_size for p in Path(data_dir).rglob("*") if p.is_file())

    print(f"corpus: {len(files)} files, {total_bytes / 1e6:.1f} MB")
    print(f"cold start to initialize: {cold_ms:.0f} ms")
    print(f"upload+extract+version all files: {upload_s:.2f} s ({len(files) / upload_s:.0f} files/s)")
    print(f"peak server RSS: {rss_mb:.1f} MB")
    print(f"data dir on disk: {disk / 1e6:.1f} MB")
    print(f"{'query':28} {'docs':>5} {'hits':>6} {'p50 ms':>8} {'p95 ms':>8}")
    for q, docs, hits, p50, p95 in rows:
        print(f"{q:28} {docs:>5} {hits:>6} {p50:>8.2f} {p95:>8.2f}")


if __name__ == "__main__":
    main()
