"""Measure how a real agent uses an isolated library, with or without skills.

Each run starts its own backend on a new temporary data directory, never data/,
and keeps all work local. Results are a regression
signal for one model on synthetic tasks, not a measure of agent quality in general.
"""

import argparse
import asyncio
import base64
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import uuid

from mcp import Client

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from symbiknow.cli.client import call  # noqa: E402

FIXTURE = Path(__file__).parent / "fixtures/skill-evals.json"
BRAIN_FIXTURE = Path(__file__).parent / "fixtures/brain-evals.json"
FACTORY_FIXTURE = Path(__file__).parent / "fixtures/factory-brain-evals.json"
PREFIX = "mcp__symbiknow__"
# Tools the server marks readOnlyHint: true. A scenario with "read_only": true gets only these, like a read-only Factory
# agent. This restricts the agent's tool list in the harness; it does not test the server's own key scopes.
READ_ONLY_TOOLS = ("focus", "read_text", "list_documents", "notes", "imagine", "changed_since", "get_taxonomy",
                   "list_jobs", "list_skills", "read_skill")


def check_library(rule, library):
    """True when the number of documents matching every given field is within min..max (default at least 1).

    folder: the document's folder starts with it; unfiled: the document has no folder; filename and text: regexes (text is case-insensitive);
    version_min: the version number is at least this."""
    found = [doc for doc in library
             if doc["folder"].startswith(rule.get("folder", ""))
             and (not rule.get("unfiled") or doc["folder"] == "")
             and re.search(rule.get("filename", ""), doc["filename"])
             and re.search(rule.get("text", ""), doc["text"], re.IGNORECASE)
             and int(doc["version"].lstrip("v") or 0) >= rule.get("version_min", 0)]
    return rule.get("min", 1) <= len(found) <= rule.get("max", len(found))


async def library_snapshot(url):
    """Every current document with its folder, filename, version and text (small evaluation libraries only)."""
    docs, cursor = [], None
    async with Client(url) as client:
        while True:
            page = await call(client, "list_documents", {"limit": 100, **({"cursor": cursor} if cursor else {})})
            docs += page.get("documents", [])
            if not page.get("has_more"):
                break
            cursor = page["next_cursor"]
        out = []
        for doc in docs:
            got = await call(client, "download", {"files": [{"document_id": doc["document_id"], "length": 262144}]})
            item = (got.get("files") or [{}])[0]
            text = base64.b64decode(item.get("content_base64") or "").decode(errors="replace")
            out.append({"folder": doc.get("folder") or "", "filename": doc["filename"],
                        "version": doc["version"], "text": text})
    return out


def check(rule, calls, answer, library=None):
    """Return True when one fixture rule holds for a run's tool calls, answer and (for library rules) the library."""
    if "library" in rule:
        return check_library(rule["library"], library or [])
    if "no_library" in rule:
        return not check_library({**rule["no_library"], "min": 1}, library or [])
    names = [name for name, _ in calls]
    if "tool" in rule:
        return rule["tool"] in names
    if "no_tool" in rule:
        return rule["no_tool"] not in names
    if "tool_any" in rule:
        return bool(set(rule["tool_any"]) & set(names))
    if "tool_json" in rule or "tool_json_any" in rule:
        pattern = rule["contains"] if rule.get("regex") else re.escape(rule["contains"])
        tools = rule.get("tool_json_any") or [rule["tool_json"]]
        return any(re.search(pattern, json.dumps(value)) for name, value in calls if name in tools)
    if "order" in rule:
        first, second = rule["order"]
        seconds = second if isinstance(second, list) else [second]
        later = [names.index(item) for item in seconds if item in names]
        return first in names and bool(later) and names.index(first) < min(later)
    if "answer" in rule:
        return bool(re.search(rule["answer"], answer))
    if "no_answer" in rule:
        return not re.search(rule["no_answer"], answer)
    if "answer_count" in rule:
        return len(re.findall(rule["answer_count"], answer)) >= rule["min"]
    raise ValueError(f"Unknown rule: {rule}")


def skills_read(calls):
    """Skill names the agent opened through the tool or the extension's resources."""
    found = []
    for name, value in calls:
        if name == "read_skill":
            found.append(value.get("name", ""))
        for uri in re.findall(r"skill://([a-z0-9-]+)/", json.dumps(value)):
            found.append(uri)
    return found


async def seed(url, documents):
    async with Client(url) as client:
        batches = {}
        for document in documents:
            batches.setdefault(document["folder"], []).append(document)
        for folder, items in batches.items():
            files = [{"relative_path": item["filename"],
                      "content_base64": base64.b64encode(item["text"].encode()).decode()}
                     for item in items]
            await call(client, "upload_folder", {"folder": folder, "files": files, "request_id": str(uuid.uuid5(uuid.NAMESPACE_URL, "seed/" + folder))})
        for _ in range(240):
            page = await call(client, "list_documents", {"limit": 100})
            rows = page.get("documents", [])
            if len(rows) >= len(documents) and all(row["searchable"] for row in rows):
                return
            await asyncio.sleep(1)
    raise TimeoutError("Seed documents were not indexed in time")


async def library_page(url):
    async with Client(url) as client:
        return (await call(client, "list_documents", {"limit": 100})).get("documents", [])


async def run_scenario(scenario, config, model, timeout, gate, system=None):
    system = scenario.get("system") or system
    allowed = [PREFIX + name for name in READ_ONLY_TOOLS] if scenario.get("read_only") else ["mcp__symbiknow"]
    command = [
        "claude", "-p", scenario["prompt"], "--output-format", "stream-json", "--verbose",
        "--model", model, "--mcp-config", str(config), "--strict-mcp-config",
        "--setting-sources", "", "--disable-slash-commands", "--no-session-persistence",
        "--tools", "", "--permission-mode", "dontAsk", "--allowedTools", *allowed,
        *(["--append-system-prompt", system] if system else []),
    ]
    async with gate:
        started = time.monotonic()
        with tempfile.TemporaryDirectory(prefix="symbiknow-eval-agent-") as directory:
            process = await asyncio.create_subprocess_exec(
                *command, cwd=directory, stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.DEVNULL, stdin=asyncio.subprocess.DEVNULL,
            )
            try:
                output, _ = await asyncio.wait_for(process.communicate(), timeout)
                timed_out = False
            except TimeoutError:
                process.kill()
                output, _ = await process.communicate()
                timed_out = True
    calls, answer = [], ""
    for line in output.decode(errors="replace").splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("type") == "assistant":
            for block in event["message"].get("content", []):
                if block.get("type") == "tool_use" and block["name"].startswith(PREFIX):
                    calls.append((block["name"].removeprefix(PREFIX), block["input"]))
        if event.get("type") == "result":
            answer = event.get("result") or ""
    return finish(scenario, calls, answer, timed_out, started)


def finish(scenario, calls, answer, timed_out, started, library=None):
    results = [dict(rule, passed=check(rule, calls, answer, library)) for rule in scenario["checks"]]
    opened = skills_read(calls)
    return {
        "id": scenario["id"], "skill": scenario["skill"], "passed": all(r["passed"] for r in results) and not timed_out,
        "timed_out": timed_out, "seconds": round(time.monotonic() - started, 1), "checks": results,
        "tools": [name for name, _ in calls], "skills_read": opened,
        "expected_skill_read": scenario["skill"] in opened, "answer": answer,
        "raw": {"calls": calls, "answer": answer, "timed_out": timed_out, "started": started},
    }


async def main(args):
    fixture = json.loads(Path(args.fixture).read_text())
    scenarios = [s for s in fixture["scenarios"] if not args.only or s["id"] in args.only]
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    data_dir = Path(tempfile.mkdtemp(prefix="symbiknow-eval-library-"))
    url = f"http://127.0.0.1:{args.port}/mcp"
    # --root measures another checkout, such as the commit before a change.
    root = Path(args.root).resolve() if args.root else ROOT
    env = dict(os.environ, SYMBIKNOW_DATA_DIR=str(data_dir),
               HF_HOME=str((ROOT / "data/models").resolve()), PYTHONPATH=str(root / "backend"))
    if args.brain:
        env["SYMBIKNOW_BRAIN"] = "1"  # serve the worker instructions and skills, as `symbiknow-brain serve` does
    server = subprocess.Popen(
        [sys.executable, "-m", "symbiknow.api.mcp", "--web", "--port", str(args.port)],
        cwd=root, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(240):
            try:
                await seed(url, fixture["seed"])
                break
            except OSError:
                await asyncio.sleep(1)
            except Exception as exc:
                if "onnect" not in str(exc) and not isinstance(exc, ExceptionGroup):
                    raise
                await asyncio.sleep(1)
        else:
            raise TimeoutError("Backend did not start")
        config = data_dir.parent / f"{data_dir.name}-mcp.json"
        config.write_text(json.dumps({"mcpServers": {"symbiknow": {"type": "http", "url": url}}}))
        gate = asyncio.Semaphore(args.jobs)
        system = Path(args.system_prompt).read_text() if args.system_prompt else fixture.get("system")
        # Scenarios run phase by phase (a brain test saves in one session and recalls in a later one); library rules
        # are checked against the library as it stands after the scenario's phase.
        results = []
        for phase in sorted({s.get("phase", 0) for s in scenarios}):
            batch = [s for s in scenarios if s.get("phase", 0) == phase]
            done = await asyncio.gather(*(run_scenario(s, config, args.model, args.timeout, gate, system) for s in batch))
            if any("library" in rule or "no_library" in rule for s in batch for rule in s["checks"]):
                for _ in range(60):  # let uploads finish indexing so their text is readable
                    rows = (await library_page(url))
                    if all(row.get("stored") for row in rows):
                        break
                    await asyncio.sleep(1)
                library = await library_snapshot(url)
                (output / f"{args.label}-library-phase{phase}.json").write_text(json.dumps(library, indent=1))
                done = [finish(s, r["raw"]["calls"], r["raw"]["answer"], r["raw"]["timed_out"], r["raw"]["started"],
                               library) for s, r in zip(batch, done)]
            results += done
        for result in results:
            result.pop("raw", None)
    finally:
        server.terminate()
        server.wait(timeout=30)
        shutil.rmtree(data_dir, ignore_errors=True)
    summary = {
        "label": args.label, "model": args.model,
        "passed": sum(r["passed"] for r in results), "total": len(results),
        "expected_skill_read": sum(r["expected_skill_read"] for r in results), "results": results,
    }
    path = output / f"{args.label}.json"
    path.write_text(json.dumps(summary, indent=1))
    print(f"{args.label}: {summary['passed']}/{summary['total']} passed, "
          f"expected skill read {summary['expected_skill_read']}/{summary['total']}")
    for result in results:
        if not result["passed"]:
            failed = [json.dumps({k: v for k, v in c.items() if k != "passed"}) for c in result["checks"] if not c["passed"]]
            print(" FAIL", result["id"], "timeout" if result["timed_out"] else failed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--label", required=True)
    parser.add_argument("--fixture", default=str(FIXTURE), help=f"Scenario file; the brain set is {BRAIN_FIXTURE}")
    parser.add_argument("--output", default="artifacts/skill-evals")
    parser.add_argument("--model", default="haiku")
    parser.add_argument("--brain", action="store_true", help="Run the server in brain mode (SYMBIKNOW_BRAIN=1); "
                        f"the worker-agent set is {FACTORY_FIXTURE}")
    parser.add_argument("--system-prompt", help="File appended to each agent's system prompt, like a user's CLAUDE.md")
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--timeout", type=float, default=300)
    parser.add_argument("--port", type=int, default=8799)
    parser.add_argument("--only", nargs="*")
    parser.add_argument("--root", help="Checkout to serve; defaults to this one")
    asyncio.run(main(parser.parse_args()))
