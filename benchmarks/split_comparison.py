"""Compare one large file with the same content split into small files.

Uses invented content in temporary folders, never data/. Indexing runs with Jev off;
the backend then restarts with the configured key so only Ask spends hosted calls.
Results describe this synthetic corpus and frozen questions, not every library.
"""

import argparse
import asyncio
import base64
import json
import os
from pathlib import Path
import random
import shutil
import statistics
import subprocess
import sys
import tempfile
import uuid

from dotenv import dotenv_values
from mcp import Client

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from symbiknow.cli.client import call  # noqa: E402

BIG, SPLIT = "Benchmark / Big", "Benchmark / Split"
HOSTED_LIMIT = 58
CHECKED = {"answered", "partial", "corrected_premise"}

# Each topic carries two invented facts. Questions paraphrase them and were frozen
# before the first run; gold values are matched literally in returned text.
TOPICS = [
    ("Tamarind ferry service", "ferry", "Harbor Crew", "Port Selene",
     "The Tamarind ferry carries at most 412 passengers on its winter timetable.",
     "How many travellers can the Tamarind ferry hold in winter?", "412 passengers",
     "Lost property from the Tamarind ferry is held at the Quayside Annex for 19 days.",
     "How long is forgotten property kept after a Tamarind ferry trip?", "19 days"),
    ("Ostrava bakery cooperative", "bakery", "Dough Guild", "Ostrava North",
     "The Ostrava cooperative bakes its rye loaves with a starter named Old Marta.",
     "What is the name of the starter behind the Ostrava rye?", "Old Marta",
     "Members of the Ostrava cooperative pay a yearly due of 275 korun.",
     "What do Ostrava cooperative members pay every year?", "275 korun"),
    ("Lindqvist observatory", "observatory", "Night Desk", "Mount Lindqvist",
     "The main Lindqvist telescope mirror measures 3.8 metres across.",
     "How wide is the primary mirror at Lindqvist?", "3.8 metres",
     "The Lindqvist observatory closes to visitors on the feast of Saint Orla.",
     "On which holiday can the public not enter Lindqvist?", "Saint Orla"),
    ("Corvid beekeeping society", "apiary", "Hive Stewards", "Corvid Valley",
     "The Corvid society treats its hives with thymol strips every 23rd of August.",
     "On which date do Corvid beekeepers apply their hive treatment?", "23rd of August",
     "The Corvid honey label is printed by Fennel & Daughters.",
     "Who prints the Corvid society's honey labels?", "Fennel & Daughters"),
    ("Varanasi textile archive", "archive", "Loom Registry", "Ghat Road",
     "The Varanasi archive stores its oldest silk at 16 degrees Celsius.",
     "What temperature protects the oldest silk in the Varanasi collection?", "16 degrees",
     "Researchers at the Varanasi archive may request 7 folios per visit.",
     "What is the per-visit folio allowance for Varanasi researchers?", "7 folios"),
    ("Pelagos marine survey", "survey", "Tide Unit", "Pelagos Reef",
     "The Pelagos survey counted 1,386 sea turtles during its spring transect.",
     "What was the spring turtle count in the Pelagos survey?", "1,386",
     "Pelagos divers must surface after 38 minutes on deep transects.",
     "What is the dive time limit on deep Pelagos transects?", "38 minutes"),
    ("Grimsby tram restoration", "tramway", "Rail Workshop", "Grimsby Depot",
     "Grimsby tram number 41 was repainted in a shade called Signal Plum.",
     "What colour did Grimsby tram 41 receive?", "Signal Plum",
     "The Grimsby restoration fund closed its appeal at 86,500 pounds.",
     "How much had the Grimsby restoration appeal raised at its close?", "86,500 pounds"),
    ("Kaito tea estate", "estate", "Leaf Office", "Kaito Terraces",
     "Kaito first-flush leaves are picked by hand for exactly 11 days.",
     "How long does the hand-picked first flush last at Kaito?", "11 days",
     "The Kaito estate ships its export tea through the port of Shimizu.",
     "Which harbor handles Kaito's export tea?", "Shimizu"),
    ("Nordhaven ski patrol", "patrol", "Snow Desk", "Nordhaven Ridge",
     "Nordhaven patrollers carry avalanche probes that are 320 centimetres long.",
     "How long are the probes used by the Nordhaven patrol?", "320 centimetres",
     "The Nordhaven radio check happens at 06:40 before lifts open.",
     "When does the morning Nordhaven radio check take place?", "06:40"),
    ("Mirabel clock museum", "museum", "Escapement Room", "Rue Mirabel",
     "The Mirabel museum's tallest longcase clock was built by Etienne Vauclair.",
     "Which maker built the tallest longcase clock at Mirabel?", "Etienne Vauclair",
     "The Mirabel winding round takes 54 minutes each Monday.",
     "How long does the Monday winding round at Mirabel take?", "54 minutes"),
    ("Zubiri orchard trust", "orchard", "Grafting Circle", "Zubiri Slopes",
     "The Zubiri trust protects a rare apple variety named Errege Gorri.",
     "Which rare apple is protected by the Zubiri trust?", "Errege Gorri",
     "Zubiri volunteers plant 640 saplings in a normal season.",
     "How many young trees do Zubiri volunteers plant per season?", "640 saplings"),
    ("Halcyon puppet theatre", "theatre", "Marionette Bench", "Halcyon Lane",
     "The Halcyon company stages its winter show in the Copper Hall.",
     "In which venue does the Halcyon winter show run?", "Copper Hall",
     "A Halcyon marionette takes 130 hours to carve and string.",
     "How many hours of work go into one Halcyon marionette?", "130 hours"),
]

SENTENCES = [
    "The {team} reviews the {thing} schedule at {site} every {n} days and records changes in the shared log.",
    "New staff at {site} shadow the {team} for {n} shifts before working alone on the {thing}.",
    "Most complaints about the {thing} concern signage near {site}, and the {team} answers them within {n} hours.",
    "The {team} keeps spare parts for the {thing} in a store room that holds {n} labelled boxes.",
    "During the wet season the {thing} needs extra checks, so the {team} adds {n} inspections at {site}.",
    "Local schools visit {site} about {n} times a year to learn how the {thing} works.",
    "The budget meeting for the {thing} is chaired by the {team} and usually lasts {n} minutes.",
    "A small committee at {site} publishes a newsletter on the {thing} with {n} short articles per issue.",
    "Insurance for the {thing} is renewed through the {team} after a review of {n} separate risks.",
    "Cleaning at {site} is planned around the {thing}, with {n} crew members on the larger rota.",
    "The {team} replaced the old notice board at {site} after {n} years of service to the {thing}.",
    "Visitors often ask how the {thing} began, and the {team} keeps a leaflet of {n} pages for them.",
    "Safety drills for the {thing} run at {site} with {n} people playing assigned roles.",
    "Power use around the {thing} fell by {n} percent after the {team} changed the lights at {site}.",
    "Suppliers for the {thing} deliver to the rear gate at {site} on {n} mornings each quarter.",
    "The {team} logs small repairs to the {thing}, and last year the list reached {n} entries.",
]


def topic_sections(topic, rng):
    name, thing, team, site, fact_one, _, _, fact_two, _, _ = topic
    sections = []
    for index, heading in enumerate(("Operations", "Staff and training", "Costs and upkeep",
                                     "Visitors and community", "Records and review")):
        lines = rng.sample(SENTENCES, 7)
        text = [line.format(thing=thing, team=team, site=site, n=rng.randint(3, 97)) for line in lines]
        if index == 1:
            text.insert(3, fact_one)
        if index == 3:
            text.insert(3, fact_two)
        sections.append((f"{name}: {heading}", " ".join(text)))
    return sections


def build_corpus():
    rng = random.Random(20261030)
    big = ["# Combined operations handbook\n"]
    split = {}
    for topic in TOPICS:
        name = topic[0]
        body = "\n\n".join(f"## {heading}\n\n{text}" for heading, text in topic_sections(topic, rng))
        big.append(f"\n{body}\n")
        slug = name.lower().replace(" ", "-") + ".md"
        # The summary states the subject only, so it adds no gold value to Library B.
        split[slug] = (f"# {name}\n\nSummary: How the {name} runs its {topic[1]} at {topic[3]}, "
                       f"including staff, costs, visitors and records.\n\n{body}\n")
    return "".join(big), split


def questions():
    rows = []
    for topic in TOPICS:
        rows.append({"topic": topic[0], "question": topic[5], "gold": topic[6]})
        rows.append({"topic": topic[0], "question": topic[8], "gold": topic[9]})
    return rows


def start(port, data_dir, key):
    env = dict(os.environ, SYMBIKNOW_DATA_DIR=str(data_dir), TYPESAFE_API_KEY=key,
               HF_HOME=str((ROOT / "data/models").resolve()))
    return subprocess.Popen(
        [sys.executable, "-m", "symbiknow.api.mcp", "--web", "--port", str(port)],
        cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def stop(server):
    server.terminate()
    server.wait(timeout=60)


async def ready(url):
    for _ in range(240):
        try:
            async with Client(url) as client:
                await client.list_tools()
            return
        except Exception:
            await asyncio.sleep(1)
    raise TimeoutError("Backend did not start")


async def seed(url, big_text, split_files):
    def encode(text):
        return base64.b64encode(text.encode()).decode()

    async with Client(url) as client:
        await call(client, "upload_folder", {
            "folder": BIG, "request_id": str(uuid.uuid4()),
            "files": [{"relative_path": "operations-handbook.md", "content_base64": encode(big_text)}]})
        await call(client, "upload_folder", {
            "folder": SPLIT, "request_id": str(uuid.uuid4()),
            "files": [{"relative_path": name, "content_base64": encode(text)}
                      for name, text in split_files.items()]})
        for _ in range(600):
            rows = (await call(client, "list_documents", {"limit": 100})).get("documents", [])
            if len(rows) == 1 + len(split_files) and all(row["searchable"] for row in rows):
                return
            await asyncio.sleep(1)
    raise TimeoutError("Benchmark files were not indexed in time")


def evidence_rows(result):
    return [row for match in result.get("matches", []) for row in match.get("evidence", [])]


async def measure_search(client, row, mode, folder):
    arguments = {"query": row["question"], "mode": mode, "limit": 5, "folder": folder}
    full = await call(client, "search", dict(arguments, detail="full"))
    compact = await call(client, "search", arguments)
    gold = row["gold"]
    passages = evidence_rows(full)
    return {
        "gold_in_results": any(gold in item.get("text", "") for item in passages),
        "gold_in_top_3_excerpts": any(gold in item.get("text", "") for item in evidence_rows(compact)[:3]),
        "passages_returned": len(passages),
    }


def cited_text(result):
    texts = []
    for match in result.get("matches", []):
        judgment = match.get("jev", {})
        supporting = set(judgment.get("supporting_chunk_ids", []))
        texts += [window.get("text", "") for window in judgment.get("evaluated_evidence", [])
                  if window.get("chunk_id") in supporting]
    return "\n".join(texts)


async def measure_ask(client, row, folder):
    result = await call(client, "ask", {"query": row["question"], "folder": folder, "detail": "full"})
    answer = result.get("answer", {})
    status = answer.get("status", "missing")
    metrics = result.get("metrics", {})
    return {
        "status": status, "answered_with_gold": status in CHECKED and row["gold"] in cited_text(result),
        "provider_calls": metrics.get("provider_calls", 0),
        "provider_input_tokens": metrics.get("provider_input_tokens", 0),
    }


def hosted_entries(data_dir):
    cache = data_dir / "temp/jev-answer-cache"
    return sum(1 for path in cache.rglob("*") if path.is_file()) if cache.exists() else 0


def summarize_search(rows):
    return {
        "questions": len(rows),
        "gold_in_results": sum(r["gold_in_results"] for r in rows),
        "gold_in_top_3_excerpts": sum(r["gold_in_top_3_excerpts"] for r in rows),
        "mean_passages_returned": round(statistics.mean(r["passages_returned"] for r in rows), 2),
    }


def summarize_ask(rows):
    statuses = {}
    for row in rows:
        statuses[row["status"]] = statuses.get(row["status"], 0) + 1
    return {
        "questions": len(rows), "answered_with_gold": sum(r["answered_with_gold"] for r in rows),
        "statuses": statuses, "provider_calls": sum(r["provider_calls"] for r in rows),
        "provider_input_tokens": sum(r["provider_input_tokens"] for r in rows),
    }


async def run_ask(url, data_dir, rows):
    """Paired questions, stopped before either library can exceed the hosted budget."""
    ask = {BIG: [], SPLIT: []}
    largest_pair = 0
    async with Client(url) as client:
        for row in random.Random(11).sample(rows, len(rows)):
            spent = hosted_entries(data_dir)
            if spent + max(largest_pair, 12) > HOSTED_LIMIT:
                break
            before = spent
            for folder in (BIG, SPLIT):
                ask[folder].append(dict(await measure_ask(client, row, folder), **row))
            largest_pair = max(largest_pair, hosted_entries(data_dir) - before)
    return ask


async def main(args):
    key = (dotenv_values(ROOT / ".env").get("TYPESAFE_API_KEY") or "").strip()
    big_text, split_files = build_corpus()
    rows = questions()
    data_dir = Path(tempfile.mkdtemp(prefix="symbiknow-split-library-"))
    url = f"http://127.0.0.1:{args.port}/mcp"
    server = start(args.port, data_dir, "")
    try:
        await ready(url)
        await seed(url, big_text, split_files)
    finally:
        stop(server)
    server = start(args.port, data_dir, key)
    try:
        await ready(url)
        search = {}
        async with Client(url) as client:
            for mode in ("semantic", "hybrid"):
                for label, folder in (("big", BIG), ("split", SPLIT)):
                    measured = [dict(await measure_search(client, row, mode, folder), **row) for row in rows]
                    search[f"{mode}_{label}"] = {"summary": summarize_search(measured), "rows": measured}
        startup_hosted = hosted_entries(data_dir)
        ask = await run_ask(url, data_dir, rows) if key and not args.no_ask else {BIG: [], SPLIT: []}
        hosted_total = hosted_entries(data_dir)
    finally:
        stop(server)
        shutil.rmtree(data_dir, ignore_errors=True)
    result = {
        "corpus": {"big_chars": len(big_text), "big_estimated_tokens": len(big_text) // 4,
                   "split_files": len(split_files),
                   "split_mean_estimated_tokens": sum(map(len, split_files.values())) // len(split_files) // 4},
        "search": search,
        "ask": {"big": {"summary": summarize_ask(ask[BIG]), "rows": ask[BIG]},
                "split": {"summary": summarize_ask(ask[SPLIT]), "rows": ask[SPLIT]}},
        "hosted_cache_entries": {"before_ask": startup_hosted, "total": hosted_total},
    }
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    (output / "results.json").write_text(json.dumps(result, indent=1))
    print(json.dumps({
        "corpus": result["corpus"], "hosted_cache_entries": result["hosted_cache_entries"],
        "search": {name: value["summary"] for name, value in search.items()},
        "ask": {name: value["summary"] for name, value in result["ask"].items()},
    }, indent=1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="artifacts/split-comparison")
    parser.add_argument("--port", type=int, default=8798)
    parser.add_argument("--no-ask", action="store_true", help="Skip hosted Ask checks")
    asyncio.run(main(parser.parse_args()))
