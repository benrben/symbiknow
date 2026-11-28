"""Twenty agents write at the same moment, over the real HTTP MCP path (one key and one session each).

(a) all of them edit the same document from the same version: exactly one edit wins per version, everyone else gets a
    clean version-conflict message, and a read-again-and-retry loop lands all twenty edits in the final text.
(b) all of them upload their own new files: every file is stored, none is lost, and every receipt matches the
    listed document and its bytes.
Run with `pytest -s backend/tests/brain/test_parallel_writers.py` to see the numbers.
"""

import asyncio
import hashlib
import random
import re
import time
import uuid

from .conftest import b64
from .test_http import call, create_key, session

WRITERS = 20
CONFLICT = re.compile(r"Expected v\d+, found v\d+")


def run_async(coroutine):
    """asyncio.run, but an assertion inside the nested MCP sessions is raised as itself, not buried in task groups."""
    try:
        return asyncio.run(coroutine)
    except BaseExceptionGroup as group:
        def leaves(error):
            if isinstance(error, BaseExceptionGroup):
                return [leaf for inner in error.exceptions for leaf in leaves(inner)]
            return [error]
        real = [e for e in leaves(group) if not isinstance(e, (asyncio.CancelledError, RuntimeError))] or leaves(group)
        raise real[0] from None


def make_keys(url):
    return [create_key(url, name=f"writer-{i:02d}", read_folders=["Shared"],
                       write_folders=["Shared", f"Factories / W{i:02d}"])["key"] for i in range(WRITERS)]


async def open_sessions(stack, url, secrets):
    return [await stack.enter_async_context(session(url, secret, actor=f"factory=f{i:02d}; job=job-{i:02d}; agent=agent-{i:02d}"))
            for i, secret in enumerate(secrets)]


def entries_in(text):
    return sorted(re.findall(r"^entry (\d\d)$", text, re.M))


def test_twenty_writers_edit_one_document_with_retries(served):
    url = served.url
    secrets = make_keys(url)
    numbers = {}

    async def run():
        from contextlib import AsyncExitStack

        async with AsyncExitStack() as stack:
            admin = await stack.enter_async_context(session(url, "admin-token-for-tests", actor="person"))
            clients = await open_sessions(stack, url, secrets)
            created = await call(admin, "upload_folder", {
                "folder": "Shared", "request_id": str(uuid.uuid4()), "wait_seconds": 20,
                "files": [{"relative_path": "log.md", "content_base64": b64("# Shared log\n\nEND\n")}]})
            document_id = created["result"]["files"][0]["document_id"]
            start = (await call(admin, "read_text", {"document_id": document_id}))["version"]
            assert start == "v1"

            barrier = asyncio.Barrier(WRITERS)
            first_round, conflicts, retries = [], [0], [0]

            async def writer(i):
                client, version = clients[i], start
                attempt = 0
                while True:
                    attempt += 1
                    assert attempt < 200, f"writer {i} never got its edit in"
                    edit = {"document_id": document_id, "expected_version": version,
                            "edits": [{"old": "END", "new": f"entry {i:02d}\nEND"}]}
                    if attempt == 1:
                        await barrier.wait()  # all twenty send the same expected_version at once
                    result = await call(client, "edit_text", edit)
                    if attempt == 1:
                        first_round.append(result)
                    if "error" not in result:
                        return
                    # A clean refusal, never a crash: the message names both versions and nothing is half-written.
                    assert CONFLICT.search(result["error"]), result["error"]
                    assert "Traceback" not in result["error"] and "Internal" not in result["error"]
                    conflicts[0] += 1
                    retries[0] += 1
                    await asyncio.sleep(random.uniform(0, 0.05))
                    read = await call(client, "read_text", {"document_id": document_id})
                    assert "error" not in read, read
                    version = read["version"]

            began = time.monotonic()
            await asyncio.gather(*(writer(i) for i in range(WRITERS)))
            numbers["seconds"] = time.monotonic() - began
            winners = [r for r in first_round if "error" not in r]
            numbers.update(first_round_winners=len(winners), first_round_conflicts=len(first_round) - len(winners),
                           conflicts=conflicts[0], retries=retries[0])
            assert len(first_round) == WRITERS and len(winners) == 1, "exactly one edit wins per version"
            assert all(CONFLICT.search(r["error"]) for r in first_round if "error" in r)

            final = await call(admin, "read_text", {"document_id": document_id})
            assert final["version"] == f"v{1 + WRITERS}", final["version"]
            assert entries_in(final["text"]) == [f"{i:02d}" for i in range(WRITERS)], "every edit is in the text, once"
            assert final["text"].startswith("# Shared log\n") and final["text"].count("END") == 1
            assert final["text"].endswith("END\n") and len(final["text"].splitlines()) == 3 + WRITERS

            # The history has exactly 1 + 20 versions; version k holds k-1 entries (no lost update, no torn write),
            # and the twenty edits came from twenty different agents.
            history = await call(admin, "download", {"files": [{"document_id": document_id, "history": True, "history_limit": 100}]})
            versions = history["files"][0]["versions"]
            assert history["files"][0]["versions_page"]["total"] == 1 + WRITERS and len(versions) == 1 + WRITERS
            assert {v["written_by"]["agent"] for v in versions if v["version"] != "v1"} == {f"agent-{i:02d}" for i in range(WRITERS)}
            for number in range(1, 2 + WRITERS):
                text = (await call(admin, "read_text", {"document_id": document_id, "version": f"v{number}"}))["text"]
                assert len(entries_in(text)) == number - 1 and text.count("END") == 1
            digest = hashlib.sha256(final["text"].encode()).hexdigest()
            assert next(v for v in versions if v["version"] == final["version"])["sha256"] == digest

    run_async(run())
    print(f"\n[20 writers, one document] {numbers}")


def test_twenty_writers_upload_their_own_files(served):
    url = served.url
    secrets = make_keys(url)
    per_writer = 3
    numbers = {}

    def content(i, n, folder):
        return f"# File {n} of writer {i:02d}\nWritten into {folder}. Unique marker {i:02d}-{n}-{uuid.uuid4().hex}.\n"

    async def run():
        from contextlib import AsyncExitStack

        async with AsyncExitStack() as stack:
            admin = await stack.enter_async_context(session(url, "admin-token-for-tests", actor="person"))
            clients = await open_sessions(stack, url, secrets)
            barrier = asyncio.Barrier(WRITERS)
            expected = {}  # (folder, filename) -> text

            async def writer(i):
                own = f"Factories / W{i:02d}"
                sent = [(own, f"own-{i:02d}-{n}.md", content(i, n, own)) for n in range(per_writer)]
                sent.append(("Shared", f"shared-{i:02d}.md", content(i, 9, "Shared")))
                expected.update({(folder, name): text for folder, name, text in sent})
                await barrier.wait()
                receipts = []
                for folder in (own, "Shared"):  # one upload_folder per folder, each carrying that folder's files
                    files = [{"relative_path": name, "content_base64": b64(text)} for f, name, text in sent if f == folder]
                    out = await call(clients[i], "upload_folder", {"folder": folder, "files": files,
                                                                   "request_id": str(uuid.uuid4()), "wait_seconds": 25})
                    assert not out.get("error"), out
                    while out["status"] not in ("completed", "failed"):  # not done in time: poll like any client
                        await asyncio.sleep(0.2)
                        out = await call(clients[i], "get_job", {"job_id": out["job_id"]})
                    assert out["status"] == "completed", out
                    assert out["result"]["complete"] is True and len(out["result"]["files"]) == len(files)
                    receipts += out["result"]["files"]
                return i, receipts

            began = time.monotonic()
            results = await asyncio.gather(*(writer(i) for i in range(WRITERS)))
            numbers["seconds"] = time.monotonic() - began
            receipts = [(i, r) for i, rs in results for r in rs]
            numbers["files"] = len(receipts)
            assert len(receipts) == WRITERS * (per_writer + 1) == len(expected)
            assert all(r["stored"] and r["folder_assigned"] and r["version"] == "v1" for _, r in receipts)
            assert len({r["document_id"] for _, r in receipts}) == len(receipts), "no two files share an id"

            # Every receipt matches the listed document, its sha256 and its bytes; the writer recorded is the sender.
            listed, cursor = {}, None
            while True:
                page = await call(admin, "list_documents", {"limit": 100, "cursor": cursor})
                if "documents" not in page:  # the listing is still being prepared: wait for its job to finish
                    job_id = page["job_id"]
                    while True:
                        job = await call(admin, "get_job", {"job_id": job_id})
                        if job["status"] == "completed":
                            page = job["result"]
                            break
                        assert job["status"] != "failed", job
                        await asyncio.sleep(0.2)
                listed.update({d["document_id"]: d for d in page["documents"]})
                cursor = page.get("next_cursor")
                if not page.get("has_more"):
                    break
            for i, receipt in receipts:
                folder = receipt["folder"]
                text = expected[(folder, receipt["relative_path"])]
                digest = hashlib.sha256(text.encode()).hexdigest()
                assert receipt["sha256"] == digest and receipt["size"] == len(text.encode())
                document = listed[receipt["document_id"]]
                assert document["sha256"] == digest and document["folder"] == folder and document["filename"] == receipt["relative_path"]
                assert receipt["written_by"]["agent"] == f"agent-{i:02d}" and receipt["written_by"]["key"] == f"writer-{i:02d}"
            for i, receipt in receipts[::7]:  # spot-check the stored bytes by reading them back
                read = await call(admin, "read_text", {"document_id": receipt["document_id"]})
                assert read["text"] == expected[(receipt["folder"], receipt["relative_path"])]
            counts = {}
            for _, receipt in receipts:
                counts[receipt["folder"]] = counts.get(receipt["folder"], 0) + 1
            assert counts["Shared"] == WRITERS and all(counts[f"Factories / W{i:02d}"] == per_writer for i in range(WRITERS))

    run_async(run())
    print(f"\n[20 writers, 80 new files] {numbers}")
