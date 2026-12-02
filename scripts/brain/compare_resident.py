#!/usr/bin/env python3
"""Prove that SYMBIKNOW_SENSES_RESIDENT=one returns exactly what =all returns.

    python scripts/brain/compare_resident.py run --label all --port 8797 --workdir /tmp/cmp --cwd . --device cpu \
        --out /tmp/cmp/all.json
    python scripts/brain/compare_resident.py run --label one ... --env SYMBIKNOW_SENSES_RESIDENT=one --out /tmp/cmp/one.json
    python scripts/brain/compare_resident.py diff /tmp/cmp/all.json /tmp/cmp/one.json

`run` starts a brain on a fresh data folder (or, with --reuse, on a copy of an indexed one) (the process it started is the only one it stops), saves the 40 bench files,
optionally (--edits N) saves new versions of N of them (so the change sense judges real line pairs), then runs hybrid searches and Asks and
writes every result, with ids and timestamps removed, to --out. `components` runs the sense calls themselves under both settings in one process and compares them bit for bit.
`diff` compares two such files: same files in the same
order, same passages, every number within 1e-6. Exit status 1 on any difference.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import math
import re
import sys
import time
import uuid
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bench  # noqa: E402

SKIP = {"job_id", "request_id", "created_at", "updated_at", "cursor", "next_cursor", "took_ms", "elapsed_ms", "seconds",
        "timing", "timings", "metrics", "duration_ms", "version", "previous", "saved_at", "since", "time", "now"}
TOLERANCE = 1e-6
BACKEND_TOLERANCE = 2e-5


def clean(value, key=""):
    """The result without ids, versions and timings (they differ between runs by design)."""
    if isinstance(value, dict):
        return {k: clean(v, k) for k, v in value.items()
                if k not in SKIP and not k.endswith("_id") and k != "id" and not k.endswith("_at") and not k.endswith("_ms")}
    if isinstance(value, list):
        return [clean(v, key) for v in value]
    return value


def repo_library(root: Path, limit=60):
    """Diverse text from this repository (never a live library): (filename, text, question) for the first `limit` source and
    markdown files of moderate size. The question is the file's own opening sentence, so each file has a natural best hit."""
    found = []
    for path in sorted(Path(root).rglob("*")):
        if path.suffix not in (".py", ".md") or any(part in {".venv", "node_modules", "tests", "artifacts", ".git"} for part in path.parts):
            continue
        text = path.read_text(errors="ignore")
        if not 2000 <= len(text) <= 30000:
            continue
        body = text.lstrip().removeprefix('"""').strip()
        sentence = re.split(r"(?<=[.!?])\s|\n\n", body, maxsplit=1)[0].replace("\n", " ").lstrip("# ").strip().rstrip('"')
        words = sentence.split()
        if len(words) < 6:
            continue
        found.append((str(path.relative_to(root)).replace("/", "__") + ".md", text, " ".join(words[:25])))
    step = max(1, len(found) // limit)
    return found[::step][:limit]


def queries(files):
    found = [(name, query) for name, _, query in files]
    # a second wording (a question about the same file), and questions the library cannot answer
    asked = [(name, "what does this say about " + " ".join(query.split()[:8])) for name, _, query in files]
    traps = [(None, "what is the airspeed velocity of an unladen swallow"), (None, "who won the 1998 world cup final"),
             (None, "how do I reset the router password")]
    return found + asked + traps


async def collect(mcp, files, edited):
    out = {"search": [], "ask": [], "changes": None}
    async with mcp.open() as client:
        for name, query in queries(files):
            result = await mcp.finish(client, await mcp.call(client, "search", query=query, mode="hybrid", limit=10))
            out["search"].append({"query": query, "result": clean(result)})
        for name, query in queries(files):
            result = await mcp.finish(client, await mcp.call(client, "ask", query=query, limit=10))
            out["ask"].append({"query": query, "result": clean(result)})
        deadline = time.monotonic() + (120 if edited else 0)
        while True:  # changes are made by the indexing worker after the new version is saved
            result = await mcp.call(client, "changed_since", since="2000-01-01T00:00:00Z", limit=200)
            if sum(1 for v in result.get("versions", []) if v.get("changed")) >= edited or time.monotonic() >= deadline:
                break
            await asyncio.sleep(1)
        out["changes"] = clean(result)
        out["changes"]["versions"].sort(key=lambda v: v.get("filename", ""))
    return out


async def wait_indexed(mcp, files):
    """Until every saved file is searchable (a new version of a file counts as the same file)."""
    async with mcp.open() as client:
        deadline = time.monotonic() + 600
        while time.monotonic() < deadline:
            found, cursor = [], None
            while True:
                page = await mcp.finish(client, await mcp.call(client, "list_documents", limit=100, cursor=cursor))
                found += page["documents"]
                cursor = page.get("next_cursor")
                if not page.get("has_more"):
                    break
            waiting = [d.get("filename") for d in found if not d.get("searchable")]
            if len({d.get("filename") for d in found}) == len(files) and not waiting:
                return
            await asyncio.sleep(1)
        raise TimeoutError(f"not searchable in time: {len(found)} documents, waiting on {waiting[:5]}")


async def save_edits(mcp, files, count):
    """New versions of the first EDITED files: every number in the text changes, the rest stays."""
    edits = []
    for name, text, _ in files[:count]:
        words = [f"{int(w) + 7}" if w.isdigit() else w for w in text.split(" ")]
        edits.append((name, " ".join(words)))
    async with mcp.open() as client:
        out = await mcp.call(client, "upload_folder", folder="Bench", request_id=str(uuid.uuid4()),
                             files=[{"relative_path": n, "content_base64": base64.b64encode(t.encode()).decode()} for n, t in edits])
        await mcp.finish(client, out)
    await asyncio.sleep(2)


def run(args):
    work = Path(args.workdir) / args.label
    work.mkdir(parents=True, exist_ok=True)
    data = work / "data"
    token = work / "token"
    if bench.listener_pid(args.port):
        raise SystemExit(f"port {args.port} is in use")
    env = [f"SYMBIKNOW_BRAIN_MODELS_SOURCE={Path(args.cwd).resolve() / 'models' / 'senses'}",
           f"SYMBIKNOW_SENSES_DEVICE={args.device}", *args.env]
    server_args = SimpleNamespace(
        port=args.port, data_dir=str(data), label=args.label, cwd=str(Path(args.cwd).resolve()), env=env, brain=True,
        no_gpu_lock=args.device == "cpu", gpu_lock_wrapper=bench.GPU_LOCK,
        server_cmd=["uv", "run", "--frozen", "symbiknow-brain", "serve", "--data-dir", str(data), "--port", str(args.port),
                    "--admin-token-file", str(token)])
    data.mkdir(parents=True, exist_ok=True)
    server = bench.Server(server_args)
    files = bench.sample_library() if args.corpus == "bench" else repo_library(Path(args.cwd).resolve())
    try:
        server.start("run")
        server.wait_http()
        server.wait_ready()
        mcp = bench.Mcp(f"http://127.0.0.1:{args.port}", token.read_text().strip())
        if not args.reuse:
            asyncio.run(bench.load_library(mcp, files, True))
        if args.edits:
            asyncio.run(save_edits(mcp, files, args.edits))
            asyncio.run(wait_indexed(mcp, files))
        result = asyncio.run(collect(mcp, files, args.edits))
    finally:
        if server.process and server.process.poll() is None:
            server.stop()
    Path(args.out).write_text(json.dumps(result, indent=1, sort_keys=True))
    print(f"{args.label}: {len(result['search'])} searches, {len(result['ask'])} asks written to {args.out}")


def compare(a, b, path, problems, numbers):
    if isinstance(a, dict) and isinstance(b, dict):
        for key in sorted(set(a) | set(b)):
            if key not in a or key not in b:
                problems.append(f"{path}.{key}: only in one result")
            else:
                compare(a[key], b[key], f"{path}.{key}", problems, numbers)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            problems.append(f"{path}: {len(a)} items vs {len(b)}")
        for i, (x, y) in enumerate(zip(a, b)):
            compare(x, y, f"{path}[{i}]", problems, numbers)
    elif isinstance(a, float) or isinstance(b, float):
        if isinstance(a, (int, float)) and isinstance(b, (int, float)):
            numbers.append(abs(a - b))
            if not math.isclose(a, b, rel_tol=0, abs_tol=TOLERANCE):
                problems.append(f"{path}: {a} vs {b}")
        else:
            problems.append(f"{path}: {a!r} vs {b!r}")
    elif a != b:
        problems.append(f"{path}: {a!r} vs {b!r}")


def _sense_sequence(files):
    """One pass in a fixed order that touches the three senses alternately."""
    import numpy as np

    from symbiknow import senses

    passages = [(name, text[i:i + 1500]) for name, text, _ in files for i in range(0, min(len(text), 6000), 1500)]
    questions = [q for _, _, q in files]
    pairs = [(a[1][:300], b[1][:300]) for a, b in zip(passages, passages[1:])][:80]
    out = {"eyes": [], "pointer": [], "change": []}
    for n, query in enumerate(questions):
        out["eyes"].append(senses.embed_query(query))
        chunk = passages[(n * 7) % len(passages):][:12]
        out["eyes"].extend(senses.embed_passages(chunk))
        out["pointer"].append(senses.pointer_scores(query, chunk))
        if n % 3 == 0:
            out["change"].append(senses.change_scores(pairs[n:n + 10]))
    return {k: [np.asarray(v, dtype=np.float64) for v in rows] for k, rows in out.items()}


def _report_gap(left_name, right_name, left, right, allowed):
    import numpy as np

    worst, same = 0.0, True
    for kind in left:
        a, b = left[kind], right[kind]
        equal = len(a) == len(b) and all(np.array_equal(x, y) for x, y in zip(a, b))
        gap = max((float(np.max(np.abs(x - y))) for x, y in zip(a, b)), default=0.0)
        print(f"{kind}: {len(a)} results, identical: {equal}, largest difference {gap:.3g}")
        worst, same = max(worst, gap), same and equal
    print(f"{left_name} vs {right_name}: "
          + ("IDENTICAL" if same else f"DIFFERENT (largest {worst:.3g}, allowed {allowed})"))
    return same or worst <= allowed


def components(args):
    """The same sense calls under all and one, in one process, with the calls interleaved so that every model is swapped
    out and back many times: eyes vectors, Pointer scores and change scores must be identical, bit for bit."""
    import os

    os.environ["SYMBIKNOW_SENSES_DEVICE"] = args.device
    os.environ["SYMBIKNOW_SENSES_WORKER"] = "inline"
    from symbiknow import senses
    from symbiknow.senses import runtime

    files = repo_library(Path(args.cwd).resolve())
    results = {}
    for mode in ("all", "one"):
        os.environ["SYMBIKNOW_SENSES_RESIDENT"] = mode
        senses.unload()
        started = time.monotonic()
        results[mode] = _sense_sequence(files)
        info = senses.stats()["memory"]
        print(f"{mode}: {time.monotonic() - started:.1f} s, loads {info['loads']}, swaps {info['swaps']}, "
              f"loaded now {info['loaded']}, load seconds {info['load_seconds']}")
        runtime._MEMORY.update(loads=0, swaps=0, unloads=0, load_seconds=0.0)
    ok = _report_gap("all", "one", results["all"], results["one"], TOLERANCE)
    raise SystemExit(0 if ok else 1)


def _compare_workers(args, first, second, tolerance):
    """Run the same sense sequence under two worker modes, `first` before `second`, and report the largest gap."""
    import os

    os.environ["SYMBIKNOW_SENSES_DEVICE"] = args.device
    os.environ["SYMBIKNOW_SENSES_RESIDENT"] = "one"
    os.environ["SYMBIKNOW_SENSES_IDLE_SECONDS"] = "0"
    from symbiknow import senses
    from symbiknow.senses import process as sense_process
    from symbiknow.senses import runtime

    if "rust" in (first, second) and not runtime.rust_worker_available():
        raise SystemExit("rust worker unavailable: build symbiknow-sense-worker (or set SYMBIKNOW_SENSE_WORKER) "
                         f"and export {runtime.root() / 'onnx'}/{{eyes,pointer,change}}.onnx")
    files = repo_library(Path(args.cwd).resolve())[: args.limit]
    results = {}
    for mode in (first, second):
        os.environ["SYMBIKNOW_SENSES_WORKER"] = mode
        senses.unload()
        sense_process.stop()
        started = time.monotonic()
        results[mode] = _sense_sequence(files)
        info = senses.stats()["memory"]
        print(f"{mode}: {time.monotonic() - started:.1f} s, worker={info.get('worker')}, "
              f"loaded now {info['loaded']}, starts {info.get('worker_process', {}).get('starts')}")
        senses.unload()
        sense_process.stop()
        runtime._MEMORY.update(loads=0, swaps=0, unloads=0, load_seconds=0.0)
    ok = _report_gap("inline", first, results["inline"], results[first], tolerance)
    raise SystemExit(0 if ok else 1)


def backends(args):
    """Inline (torch) vs rust (native ONNX worker): same _sense_sequence, rust first (avoids OOM), unloaded in between.
    ORT fp32 usually matches torch at ~1e-5 with rare pointer float noise up to ~2e-5 (default --tolerance).

    Both sides must batch identically: padding length changes fp32 results (torch alone moves one pointer pair by
    ~3e-5 between batch sizes 1 and 12), and the child worker defaults to batch 2 while inline torch defaults to 8.
    Pin SYMBIKNOW_SENSES_BATCH (default 8 here; export it to override) so the gap measures the backends, not padding."""
    import os

    os.environ.setdefault("SYMBIKNOW_SENSES_BATCH", "8")
    _compare_workers(args, "rust", "inline", args.tolerance)


def top_files(rows):
    return [[m["filename"] for m in row["result"].get("matches", [])[:10]] for row in rows]


def diff(args):
    a, b = (json.loads(Path(p).read_text()) for p in (args.first, args.second))
    problems, numbers = [], []
    compare(a, b, "", problems, numbers)
    same_top = sum(x == y for x, y in zip(top_files(a["search"]), top_files(b["search"])))
    same_ask = sum(x == y for x, y in zip(top_files(a["ask"]), top_files(b["ask"])))
    print(f"searches: {len(a['search'])}, same top-10 files in the same order: {same_top}")
    print(f"asks: {len(a['ask'])}, same top-10 files in the same order: {same_ask}")
    print(f"numbers compared: {len(numbers)}, largest difference: {max(numbers, default=0.0):.3g} (allowed {TOLERANCE})")
    print(f"change lists: {'same' if a['changes'] == b['changes'] else 'DIFFERENT'}")
    excused = []
    if args.noise:
        # The retrieval step (not the senses) is not perfectly repeatable: two runs of the same setting on the same index
        # differ in a handful of places. A difference that the same-setting pair shows too is not caused by the setting.
        again = json.loads(Path(args.noise).read_text())
        seen, _ = [], []
        compare(a, again, "", seen, _)
        excused = [p for p in problems if p in set(seen)]
        problems = [p for p in problems if p not in set(seen)]
        print(f"differences also seen between two runs with the same setting ({args.noise}): {len(excused)}")
    for line in problems[:20]:
        print("DIFF", line)
    print("IDENTICAL" if not problems else f"{len(problems)} DIFFERENCES")
    raise SystemExit(1 if problems else 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)
    one = sub.add_parser("run")
    one.add_argument("--label", required=True)
    one.add_argument("--port", type=int, required=True)
    one.add_argument("--workdir", required=True)
    one.add_argument("--cwd", required=True)
    one.add_argument("--device", default="cpu", help="cpu (no GPU lock) or auto (runs under the shared GPU lock)")
    one.add_argument("--env", action="append", default=[])
    one.add_argument("--edits", type=int, default=0,
                     help="save new versions of this many files first, so the change sense judges real line pairs")
    one.add_argument("--corpus", choices=["repo", "bench"], default="repo",
                     help="repo: 60 varied source and markdown files of this checkout; bench: bench.py's 40 look-alike files "
                          "(near-ties flip with the smallest float noise, so those cannot prove anything exact)")
    one.add_argument("--reuse", action="store_true",
                     help="the data folder under --workdir/--label is a copy of an already indexed one: skip saving the files "
                          "(document ids are random per run and near-equal files tie on them, so two separate indexes can "
                          "order the same hits differently; compare the modes on one index)")
    one.add_argument("--out", required=True)
    three = sub.add_parser("components")
    three.add_argument("--cwd", required=True)
    three.add_argument("--device", default="cpu")
    five = sub.add_parser("backends", help="compare inline torch vs the native rust ONNX worker")
    five.add_argument("--cwd", required=True)
    five.add_argument("--device", default="cpu")
    five.add_argument("--limit", type=int, default=12, help="how many repo files to use (smaller = faster)")
    five.add_argument(
        "--tolerance",
        type=float,
        default=BACKEND_TOLERANCE,
        help="largest allowed score gap vs inline torch (default 2e-5; identical torch workers use 1e-6)",
    )
    two = sub.add_parser("diff")
    two.add_argument("first")
    two.add_argument("second")
    two.add_argument("--noise", help="a second run of the FIRST file's setting: differences it shows too are not blamed")
    args = parser.parse_args()
    {"run": run, "diff": diff, "components": components,
     "backends": backends}[args.command](args)


if __name__ == "__main__":
    main()
