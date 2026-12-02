#!/usr/bin/env python3
"""Measure one Symbiknow server (brain mode or today's app) on the same small sample library.

    python scripts/brain/bench.py --label brain --port 8802 --data-dir /tmp/b1 --cwd /path/to/project \
        --admin-token-file /tmp/b1/token --brain --env SYMBIKNOW_BRAIN_MODELS_SOURCE=/path/models/senses \
        -- uv run symbiknow-brain serve --data-dir /tmp/b1 --port 8802 --admin-token-file /tmp/b1/token

    python scripts/brain/bench.py --label app --port 8803 --data-dir /tmp/a1 --cwd /path/to/worktree \
        --env SYMBIKNOW_DATA_DIR=/tmp/a1 -- uv run --frozen symbiknow --web --port 8803

Everything after `--` is the server command; it is wrapped in the shared GPU lock (--gpu-lock-wrapper, or
--no-gpu-lock). The script starts the server twice on the same data folder:
  1. cold: empty folder; saves the 40 sample files and waits until all are searchable; stops the server.
  2. warm: starts again; times start -> HTTP up -> (brain) /health ready -> first hybrid search answered; waits 5 s
     idle and reads memory; runs 20 hybrid searches one after another (polling get_job like any client) while
     sampling memory every 100 ms; the brain also runs 20 more with wait_seconds=20 (inline, no polling).
Memory is the resident size (ps RSS) of the server process and everything it started, plus the macOS physical
footprint of the server process (which also counts GPU memory). It prints one JSON object. Run it from an
environment that has the `mcp` package (the brain project's). Only ever stops the process it started.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import contextlib
import json
import os
import random
import re
import shutil
import signal
import statistics
import subprocess
import threading
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

import httpx2
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

GPU_LOCK = "/Users/benreich/Projects/symbiknow/scripts/with_gpu_lock.py"
SUBJECTS = [
    "harbor tide gauge", "glacier core drill", "orchard frost fan", "bridge strain sensor", "kiln firing schedule",
    "beehive scale", "telescope mirror coating", "railway signal relay", "vineyard drip irrigation", "lighthouse lens",
    "sourdough starter", "wind turbine gearbox", "cheese cave humidity", "pottery glaze recipe", "drone battery pack",
    "seed vault inventory", "canal lock gate", "desalination membrane", "violin varnish", "rooftop solar inverter",
    "weather balloon payload", "tea fermentation tank", "bicycle hub dynamo", "coral nursery rack", "tram brake test",
    "greenhouse co2 valve", "mushroom spawn room", "ferry engine log", "hot spring pump", "clock tower escapement",
    "peat bog sampler", "fishway counter", "salt pan harvest", "map printing press", "volcano seismometer",
    "ice rink compressor", "cable car grip", "shipping container crane", "radio mast guy wire", "quarry blast monitor",
]
VERBS = ["is checked", "is logged", "is replaced", "is calibrated", "is cleaned", "is inspected"]


def sample_library() -> list[tuple[str, str, str]]:
    """40 deterministic markdown files: (filename, text, query that should find it)."""
    rng = random.Random(20261128)
    files = []
    for number, subject in enumerate(SUBJECTS):
        code = f"{rng.randint(1000, 9999)}"
        steps = [f"The {subject} {rng.choice(VERBS)} every {rng.randint(2, 40)} days by the {rng.choice(['north', 'south', 'east', 'west'])} crew."
                 for _ in range(6)]
        text = (f"# {subject.title()} handbook\n\nUnit code {code} covers the {subject}. "
                f"The limit for the {subject} is {rng.randint(10, 900)} units and the spare part box is {rng.choice(['red', 'blue', 'green', 'grey'])}.\n\n"
                + "\n".join(f"- {step}" for step in steps)
                + f"\n\nWhen the {subject} fails, call the duty phone and write down the unit code {code}.\n")
        files.append((f"{number:02d}-{subject.replace(' ', '-')}.md", text, f"how often is the {subject} checked and what is its limit"))
    return files


class Mcp:
    def __init__(self, url: str, token: str | None):
        self.url, self.token = url, token

    @contextlib.asynccontextmanager
    async def open(self):
        headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
        http = httpx2.AsyncClient(headers=headers, timeout=600)
        async with Client(streamable_http_client(self.url + "/mcp", http_client=http)) as client:
            yield client

    @staticmethod
    async def call(client, tool, **arguments):
        result = await client.call_tool(tool, {k: v for k, v in arguments.items() if v is not None})
        if result.is_error:
            raise RuntimeError(f"{tool}: {result.content[0].text}")
        return result.structured_content

    async def finish(self, client, out, poll=0.025, timeout=600):
        """The finished job result; polls get_job unless the call already carried it.

        Default 600s: indexing ~40 docs with one-at-a-time senses on CPU often needs >3 minutes.
        """
        if not out.get("job_id") or out.get("status") == "completed" and "result" in out:
            return out.get("result", out)
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            job = await self.call(client, "get_job", job_id=out["job_id"])
            if job["status"] == "completed":
                return job.get("result") or {}
            if job["status"] == "failed":
                raise RuntimeError(f"job failed: {job.get('error')}")
            await asyncio.sleep(poll)
        raise TimeoutError("job did not finish")


# --- processes and memory ------------------------------------------------------------------------------------


def listener_pid(port: int) -> int | None:
    """The pid listening on the port (needs `lsof`; on a slim Linux image: apt-get install lsof)."""
    out = subprocess.run(["lsof", "-nP", f"-tiTCP:{port}", "-sTCP:LISTEN"], capture_output=True, text=True).stdout.split()
    return int(out[0]) if out else None


def tree_rss_mb(pid: int) -> float:
    rows = {}
    for line in subprocess.run(["ps", "-axo", "pid=,ppid=,rss="], capture_output=True, text=True).stdout.splitlines():
        p, parent, rss = (int(x) for x in line.split())
        rows[p] = (parent, rss)
    members, grew = {pid}, True
    while grew:
        grew = False
        for p, (parent, _) in rows.items():
            if parent in members and p not in members:
                members.add(p)
                grew = True
    return sum(rows[p][1] for p in members if p in rows) / 1024


def footprint_mb(pid: int) -> float | None:
    """The macOS physical footprint; None where the `footprint` tool does not exist (Linux)."""
    if shutil.which("footprint") is None:
        return None
    text = subprocess.run(["footprint", "-p", str(pid)], capture_output=True, text=True).stdout
    match = re.search(r"Footprint:\s*([\d.]+)\s*(KB|MB|GB)", text)
    if not match:
        return None
    return float(match.group(1)) * {"KB": 1 / 1024, "MB": 1, "GB": 1024}[match.group(2)]


class PeakSampler:
    """Samples the server's resident size (process tree) every 100 ms, and its macOS physical footprint (which counts
    compressed and GPU memory; resident size shrinks when idle pages are compressed) about every second.
    .peak and .peak_footprint are the largest values seen (MB)."""

    def __init__(self, pid):
        self.pid, self.peak, self.peak_footprint, self._stop = pid, 0.0, 0.0, threading.Event()
        self._thread = threading.Thread(target=self._run, daemon=True)

    def _run(self):
        tick = 0
        while not self._stop.is_set():
            self.peak = max(self.peak, tree_rss_mb(self.pid))
            if tick % 10 == 0:
                self.peak_footprint = max(self.peak_footprint, footprint_mb(self.pid) or 0.0)
            tick += 1
            time.sleep(0.1)

    def __enter__(self):
        self._thread.start()
        return self

    def __exit__(self, *exc):
        self._stop.set()
        self._thread.join()


class Server:
    def __init__(self, args):
        self.args, self.process, self.pid = args, None, None

    def start(self, tag: str):
        a = self.args
        command = ([] if a.no_gpu_lock else ["uv", "run", "python", a.gpu_lock_wrapper, "--dev", "--owner", "brain-e2e",
                                              "--mem-gb", "3", "--max-seconds", "1700", "--"]) + a.server_cmd
        env = dict(os.environ)
        env.pop("VIRTUAL_ENV", None)
        env.update(dict(item.split("=", 1) for item in a.env))
        self.log = open(Path(a.data_dir).parent / f"{a.label}-{tag}.log", "wb")
        self.started = time.monotonic()
        self.process = subprocess.Popen(command, cwd=a.cwd, env=env, stdout=self.log, stderr=subprocess.STDOUT,
                                        stdin=subprocess.DEVNULL, start_new_session=True)

    def wait_http(self, timeout=900) -> float:
        a = self.args
        path = "/health" if a.brain else "/api/progress"
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if self.process.poll() is not None:
                raise RuntimeError(f"server exited early with {self.process.returncode}; see {self.log.name}")
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{a.port}{path}", timeout=2) as reply:
                    reply.read()
                self.pid = listener_pid(a.port)
                return time.monotonic() - self.started
            except urllib.error.HTTPError:
                self.pid = listener_pid(a.port)
                return time.monotonic() - self.started  # answering, whatever the status
            except OSError:
                time.sleep(0.05)
        raise TimeoutError("HTTP never came up")

    def wait_ready(self, timeout=900) -> float:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{self.args.port}/health", timeout=2) as reply:
                    if json.loads(reply.read()).get("status") == "ready":
                        return time.monotonic() - self.started
            except (OSError, ValueError):
                pass
            time.sleep(0.05)
        raise TimeoutError("never ready")

    def stop(self):
        """SIGTERM the server process this script started; wait for the whole command to exit; confirm the port is free."""
        pid = listener_pid(self.args.port)
        if pid:
            os.kill(pid, signal.SIGTERM)
        try:
            self.process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(self.process.pid, signal.SIGKILL)  # our own session only
            self.process.wait()
        for _ in range(100):
            if listener_pid(self.args.port) is None:
                break
            time.sleep(0.1)
        assert listener_pid(self.args.port) is None, "port still in use"
        self.log.close()


def pct(values, q):
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, max(0, int(round(q * (len(ordered) - 1)))))]


# --- the phases -----------------------------------------------------------------------------------------------


async def load_library(mcp: Mcp, files, brain: bool):
    async with mcp.open() as client:
        for start in range(0, len(files), 32):
            batch = files[start:start + 32]
            out = await mcp.call(client, "upload_folder", folder="Bench", request_id=str(uuid.uuid4()),
                                 wait_seconds=20 if brain else None,
                                 files=[{"relative_path": n, "content_base64": base64.b64encode(t.encode()).decode()} for n, t, _ in batch])
            done = await mcp.finish(client, out)
            assert all(f.get("stored") for f in done["files"]), done
        deadline = time.monotonic() + 600
        while time.monotonic() < deadline:
            found, cursor = [], None
            while True:
                page = await mcp.finish(client, await mcp.call(client, "list_documents", limit=100, cursor=cursor))
                found += page["documents"]
                cursor = page.get("next_cursor")
                if not page.get("has_more"):
                    break
            if len(found) == len(files) and all(d.get("searchable") for d in found):
                return
            await asyncio.sleep(1)
        raise TimeoutError("sample library not searchable in time")


async def timed_search(mcp: Mcp, client, query, expected, wait: bool):
    began = time.perf_counter()
    out = await mcp.call(client, "search", query=query, mode="hybrid", limit=10, wait_seconds=20 if wait else None)
    result = await mcp.finish(client, out)
    took = time.perf_counter() - began
    matches = result.get("matches", [])
    return took, any(m["filename"] == expected for m in matches[:3]), len(matches)


async def measure(mcp: Mcp, files, server: Server, brain: bool, settle: float):
    out = {}
    idle_wait = float(getattr(server.args, "idle_wait", 0) or 0.0)
    async with mcp.open() as client:
        first = await timed_search(mcp, client, files[0][2], files[0][0], wait=False)
        out["first_search_done_s"] = round(time.monotonic() - server.started, 2)
        out["first_search_s"] = round(first[0], 2)
        out["first_search_matches"] = first[2]
        await asyncio.sleep(settle)
        out["idle_rss_mb"] = round(tree_rss_mb(server.pid), 0)
        out["idle_footprint_mb"] = footprint_mb(server.pid)

        queries = files[:20]
        latencies, hits = [], 0
        with PeakSampler(server.pid) as search_peak:
            for name, _, query in queries:
                took, hit, _ = await timed_search(mcp, client, query, name, wait=False)
                latencies.append(took)
                hits += hit
        out["searches"] = len(latencies)
        out["poll_median_ms"] = round(statistics.median(latencies) * 1000, 0)
        out["poll_p95_ms"] = round(pct(latencies, 0.95) * 1000, 0)
        out["poll_min_ms"] = round(min(latencies) * 1000, 0)
        out["poll_max_ms"] = round(max(latencies) * 1000, 0)
        out["target_in_top3"] = f"{hits}/{len(latencies)}"
        out["peak_rss_mb"] = round(search_peak.peak, 0)
        out["peak_search_footprint_mb"] = round(search_peak.peak_footprint, 0) or None
        out["footprint_after_searches_mb"] = round(footprint_mb(server.pid) or 0.0, 0) or None
        # Ask: Pointer scores every retrieved passage (and the line scorer runs), so all senses are used
        latencies = []
        with PeakSampler(server.pid) as ask_peak:
            for name, _, query in files[20:30]:
                began = time.perf_counter()
                result = await mcp.finish(client, await mcp.call(client, "ask", query=query, limit=10))
                latencies.append(time.perf_counter() - began)
                assert "answer" in result, result
        out["asks"] = len(latencies)
        out["ask_median_ms"] = round(statistics.median(latencies) * 1000, 0)
        out["ask_p95_ms"] = round(pct(latencies, 0.95) * 1000, 0)
        out["peak_ask_rss_mb"] = round(ask_peak.peak, 0)
        out["peak_ask_footprint_mb"] = round(ask_peak.peak_footprint, 0) or None
        out["after_use_rss_mb"] = round(tree_rss_mb(server.pid), 0)
        out["after_use_footprint_mb"] = footprint_mb(server.pid)
        # Close the MCP stream before a long idle: keeping it open for minutes often ends in
        # httpx ReadError when the next call runs (streamable HTTP / proxy idle cutoffs).
        if idle_wait <= 0 and brain:
            latencies, hits = [], 0
            for name, _, query in files[20:40]:
                took, hit, _ = await timed_search(mcp, client, query, name, wait=True)
                latencies.append(took)
                hits += hit
            out["wait_median_ms"] = round(statistics.median(latencies) * 1000, 0)
            out["wait_p95_ms"] = round(pct(latencies, 0.95) * 1000, 0)
            out["wait_target_in_top3"] = f"{hits}/{len(latencies)}"
    if idle_wait > 0:
        await asyncio.sleep(idle_wait)
        out["idle_wait_s"] = idle_wait
        out["after_idle_rss_mb"] = round(tree_rss_mb(server.pid), 0)
        out["after_idle_footprint_mb"] = footprint_mb(server.pid)
        if brain:
            async with mcp.open() as client:
                latencies, hits = [], 0
                for name, _, query in files[20:40]:
                    took, hit, _ = await timed_search(mcp, client, query, name, wait=True)
                    latencies.append(took)
                    hits += hit
                out["wait_median_ms"] = round(statistics.median(latencies) * 1000, 0)
                out["wait_p95_ms"] = round(pct(latencies, 0.95) * 1000, 0)
                out["wait_target_in_top3"] = f"{hits}/{len(latencies)}"
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--label", required=True)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--data-dir", required=True, help="the server's data folder (also used to place its log files)")
    parser.add_argument("--cwd", required=True, help="where the server command runs")
    parser.add_argument("--env", action="append", default=[], help="KEY=VALUE for the server")
    parser.add_argument("--brain", action="store_true", help="the server is a brain (admin token, /health, wait_seconds)")
    parser.add_argument("--admin-token-file")
    parser.add_argument("--gpu-lock-wrapper", default=GPU_LOCK)
    parser.add_argument("--no-gpu-lock", action="store_true")
    parser.add_argument("--settle", type=float, default=5.0, help="idle seconds before reading idle memory")
    parser.add_argument("--idle-wait", type=float, default=0.0,
                        help="after the searches and asks, wait this many seconds with no calls and read memory again")
    parser.add_argument("--cold-pause", type=float, default=0.0,
                        help="seconds to wait after the first start before saving files (today's app: files saved while "
                             "its models are still importing can fail indexing; the brain waits for ready instead)")
    parser.add_argument("server_cmd", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    args.server_cmd = [c for c in args.server_cmd if c != "--"] if args.server_cmd[:1] == ["--"] else args.server_cmd
    if args.port in (8765, 8790) or listener_pid(args.port):
        raise SystemExit(f"port {args.port} is not free or is reserved")
    Path(args.data_dir).mkdir(parents=True, exist_ok=True)
    files = sample_library()
    result = {"label": args.label, "files": len(files), "bytes": sum(len(t.encode()) for _, t, _ in files)}

    server = Server(args)
    try:
        # 1. cold start on an empty folder, then load the sample library
        server.start("cold")
        result["cold_http_up_s"] = round(server.wait_http(), 2)
        if args.brain:
            result["cold_ready_s"] = round(server.wait_ready(), 2)
        token = Path(args.admin_token_file).read_text().strip() if args.admin_token_file else None
        mcp = Mcp(f"http://127.0.0.1:{args.port}", token)
        time.sleep(args.cold_pause)
        began = time.monotonic()
        with PeakSampler(server.pid) as index_peak:
            asyncio.run(load_library(mcp, files, args.brain))
        result["load_and_index_s"] = round(time.monotonic() - began, 1)
        result["peak_index_rss_mb"] = round(index_peak.peak, 0)
        result["peak_index_footprint_mb"] = round(index_peak.peak_footprint, 0) or None
        server.stop()

        # 2. warm start on the populated folder
        server.start("warm")
        result["warm_http_up_s"] = round(server.wait_http(), 2)
        if args.brain:
            result["warm_ready_s"] = round(server.wait_ready(), 2)
        result.update(asyncio.run(measure(mcp, files, server, args.brain, args.settle)))
        result["server_pid"] = server.pid
    finally:
        if server.process and server.process.poll() is None:
            server.stop()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
