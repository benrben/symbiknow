#!/usr/bin/env python3
"""End-to-end smoke test of brain mode over real HTTP MCP: Factory isolation, delete rights, auth, admin, written_by.

Against a server that is already running:

    python scripts/brain/smoke.py --url http://127.0.0.1:8801 --admin-token-file /path/to/token

Or let it start (and stop) its own brain on a temp data dir, the way Factory Anything does:

    python scripts/brain/smoke.py --launch --data-dir /tmp/brain-smoke --port 8801 \
        [--models-source /path/to/models/senses]

Run it from a project that has symbiknow installed (it needs the `mcp` client). It creates two keys (A and B: read
and write "Factories / <X>" and "Shared", no delete right) plus a short-lived one, saves a handful of files, prints a
PASS/FAIL table and exits 1 if any check failed. Every check looks at the returned content, not only at "no error".
Each run uses fresh random words, so it can run again against the same server.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import contextlib
import json
import re
import sys
import time
import uuid
from pathlib import Path

import httpx2
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

RESULTS: list[tuple[str, str, bool, str]] = []
EVIDENCE: dict[str, object] = {}


def record(section: str, name: str, ok: bool, detail: str = "") -> bool:
    RESULTS.append((section, name, bool(ok), detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {section:<12} {name}" + (f"  ({detail})" if detail else ""), flush=True)
    return bool(ok)


def b64(text: str) -> str:
    return base64.b64encode(text.encode()).decode()


class Out:
    def __init__(self, ok: bool, data: dict | None, text: str = ""):
        self.ok, self.data, self.text = ok, data or {}, text

    @property
    def error(self) -> str:
        return self.text


class Agent:
    """One MCP session over streamable HTTP with a bearer key and an X-Brain-Actor header."""

    def __init__(self, name: str, url: str, secret: str, actor: str | None):
        self.name, self.url, self.secret, self.actor = name, url, secret, actor
        self.client: Client | None = None
        self.job_polls = 0

    async def open(self, stack: contextlib.AsyncExitStack):
        headers = {"Authorization": f"Bearer {self.secret}"}
        if self.actor:
            headers["X-Brain-Actor"] = self.actor
        self.http = httpx2.AsyncClient(headers=headers, timeout=120)
        self.client = await stack.enter_async_context(Client(streamable_http_client(self.url + "/mcp", http_client=self.http)))
        return self

    def act_as(self, actor: str):
        """Change X-Brain-Actor for the next requests of this session (each MCP message is resolved on its own)."""
        self.actor = actor
        self.http.headers["X-Brain-Actor"] = actor

    async def call(self, tool: str, **arguments) -> Out:
        arguments = {k: v for k, v in arguments.items() if v is not None}
        try:
            result = await self.client.call_tool(tool, arguments)
        except Exception as error:  # transport or protocol error
            return Out(False, None, f"{type(error).__name__}: {error}")
        if result.is_error:
            return Out(False, None, result.content[0].text if result.content else "error")
        return Out(True, result.structured_content)

    async def job(self, out: Out, timeout: float = 120) -> Out:
        """The finished job's result as an Out; polls get_job only when the call did not already return it."""
        data = out.data
        if not out.ok or not data.get("job_id") or data.get("status") == "completed" and "result" in data:
            return Out(out.ok, data.get("result", data) if data.get("status") == "completed" else data, out.text)
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            self.job_polls += 1
            polled = await self.call("get_job", job_id=data["job_id"])
            if not polled.ok:
                return polled
            if polled.data.get("status") == "completed":
                return Out(True, polled.data.get("result") or {})
            if polled.data.get("status") == "failed":
                return Out(False, None, str(polled.data.get("error")))
            await asyncio.sleep(0.4)
        return Out(False, None, "job did not finish in time")

    async def find(self, query: str, mode: str = "hybrid", **options) -> tuple[Out, list]:
        """search with wait_seconds=20 (jobs finish inline); the matches list."""
        out = await self.call("search", query=query, mode=mode, limit=20, wait_seconds=20, **options)
        done = await self.job(out)
        return done, (done.data.get("matches") or []) if done.ok else []

    async def save(self, folder: str, name: str, text: str) -> dict | None:
        out = await self.call("upload_folder", folder=folder, request_id=str(uuid.uuid4()), wait_seconds=20,
                              files=[{"relative_path": name, "content_base64": b64(text)}])
        done = await self.job(out)
        files = done.data.get("files") if done.ok else None
        return files[0] if files and files[0].get("stored") else None


def got_nothing(out: Out) -> bool:
    """A refused download: a tool error, or per-file errors with no bytes and no history."""
    if not out.ok:
        return True
    files = out.data.get("files") or []
    return bool(files) and all(f.get("error") and not f.get("content_base64") and not f.get("versions") for f in files)


def mentions(value, words) -> bool:
    text = json.dumps(value, default=str).lower() if not isinstance(value, str) else value.lower()
    return any(word.lower() in text for word in words)


def ids_of(matches) -> set:
    return {m.get("document_id") for m in matches}


class Smoke:
    def __init__(self, url: str, admin_token: str):
        self.url, self.admin_token = url, admin_token
        self.rest_admin = {"Authorization": f"Bearer {admin_token}"}
        self.rid = uuid.uuid4().hex[:6]

    # --- plain HTTP ---------------------------------------------------------------------------------------

    def http(self, method: str, path: str, token: str | None = None, **kwargs) -> httpx2.Response:
        headers = dict(kwargs.pop("headers", {}))
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return httpx2.request(method, self.url + path, headers=headers, timeout=60, **kwargs)

    def create_key(self, name: str, folders: list[str], can_delete: bool | None = None) -> dict:
        body = {"name": name, "read_folders": folders, "write_folders": folders}
        if can_delete is not None:
            body["can_delete"] = can_delete
        reply = self.http("POST", "/brain/keys", self.admin_token, json=body)
        record("setup", f"admin API creates key {name} (201)", reply.status_code == 201 and reply.json().get("key"), f"HTTP {reply.status_code}")
        return reply.json()

    # --- the run ------------------------------------------------------------------------------------------

    async def run(self):
        r = self.rid
        a_name, b_name, c_name = f"smoke-a-{r}", f"smoke-b-{r}", f"smoke-c-{r}"
        key_a = self.create_key(a_name, ["Factories / A", "Shared"])
        key_b = self.create_key(b_name, ["Factories / B", "Shared"])
        key_c = self.create_key(c_name, ["Shared"])
        record("setup", "can_delete defaults to false", key_a.get("can_delete") is False and key_b.get("can_delete") is False)
        listed = self.http("GET", "/brain/keys", self.admin_token).json().get("keys", [])
        record("setup", "key list shows both keys but never a secret",
               {a_name, b_name} <= {k["name"] for k in listed} and not mentions(listed, [key_a["key"], key_b["key"]]))

        async with contextlib.AsyncExitStack() as stack:
            A = await Agent("A", self.url, key_a["key"], f"factory=A; job=job-a-{r}; agent=writer-a").open(stack)
            B = await Agent("B", self.url, key_b["key"], f"factory=B; job=job-b-{r}; agent=writer-b").open(stack)
            ADM = await Agent("admin", self.url, self.admin_token, "person").open(stack)
            await self.scenario(A, B, ADM, key_c)

    async def scenario(self, A: Agent, B: Agent, ADM: Agent, key_c: dict):
        r = self.rid
        A_WORDS, B_WORDS = ["quokka", "lantern"], ["narwhal", "compass"]
        a_text = f"# Factory A notes\nThe quokka protocol of Factory A uses lantern port 7341. Run {r}.\n"
        b_text = f"# Factory B notes\nThe narwhal ledger of Factory B uses compass port 5522. Run {r}.\n"
        s_text = f"# Shared notes\nThe shared heron registry listens on beacon port 9100. Run {r}.\n"

        # ---- writes: A into its folder and Shared, B into its folder -------------------------------------
        a = await A.save("Factories / A", f"alpha-{r}.md", a_text)
        a_shared = await A.save("Shared", f"shared-{r}.md", s_text)
        a_spare = await A.save("Factories / A", f"spare-ui-{r}.md", f"# Spare\nA disposable zebra file for the UI API delete. Run {r}.\n")
        b = await B.save("Factories / B", f"beta-{r}.md", b_text)
        b_spare = await B.save("Factories / B", f"spare-mcp-{r}.md", f"# Spare\nA disposable okapi file for the MCP delete. Run {r}.\n")
        record("writes", "A saves a file into Factories / A", a is not None)
        record("writes", "A saves a file into Shared", a_shared is not None)
        record("writes", "B saves a file into Factories / B", b is not None)
        if not (a and a_shared and b and a_spare and b_spare):
            record("writes", "stop: the files were not saved", False)
            return
        a_id, s_id, b_id = a["document_id"], a_shared["document_id"], b["document_id"]
        record("writes", "receipts carry sha256, size and the right folder",
               a["sha256"] and a["size"] == len(a_text.encode()) and a["folder"] == "Factories / A" and a_shared["folder"] == "Shared"
               and b["folder"] == "Factories / B")

        await self.wait_indexed(ADM, {a_id: "v1", b_id: "v1"}, label="v1 indexed (so the edit gets a change list)")

        # Make a second version of each Factory file, from another job/agent, so history and changes have content.
        A.act_as(f"factory=A; job=job-a2-{r}; agent=editor-a")
        B.act_as(f"factory=B; job=job-b2-{r}; agent=editor-b")
        edit_a = await A.call("edit_text", document_id=a_id, expected_version="v1",
                              edits=[{"old": "port 7341", "new": "port 7342"}])
        edit_b = await B.call("edit_text", document_id=b_id, expected_version="v1",
                              edits=[{"old": "port 5522", "new": "port 5523"}])
        record("writes", "A edits its own file (v2)", edit_a.ok and edit_a.data.get("version") == "v2", edit_a.error)
        record("writes", "B edits its own file (v2)", edit_b.ok and edit_b.data.get("version") == "v2", edit_b.error)
        a_text2, b_text2 = a_text.replace("7341", "7342"), b_text.replace("5522", "5523")
        await self.wait_indexed(ADM, {a_id: "v2", s_id: "v1", b_id: "v2", a_spare["document_id"]: "v1", b_spare["document_id"]: "v1"})
        note_a = await A.call("conclude", document_id=a_id, version="v2", line=a_text2.splitlines()[1],
                              message="Check that the port is open.", author="smoke-a")
        note_b = await B.call("conclude", document_id=b_id, version="v2", line=b_text2.splitlines()[1],
                              message="Check the ledger port.", author="smoke-b")
        record("writes", "A and B leave a note on their own file", note_a.ok and note_b.ok, note_a.error or note_b.error)

        folder_before = {f: {d["document_id"] for d in await self.documents(ADM, f)} for f in ("Factories / A", "Factories / B")}

        # ---- isolation, both ways ------------------------------------------------------------------------
        await self.isolation("A", A, a_id, a_text2, A_WORDS, "Factories / A", b_id, "v2", B_WORDS, "Factories / B", ADM)
        await self.isolation("B", B, b_id, b_text2, B_WORDS, "Factories / B", a_id, "v2", A_WORDS, "Factories / A", ADM)

        # The other Factory's files are exactly as they were and nothing stray was saved there.
        now_a, now_b = await ADM.call("read_text", document_id=a_id), await ADM.call("read_text", document_id=b_id)
        record("integrity", "after every attempt: A's file and B's file unchanged (v2, same text)",
               now_a.data.get("text") == a_text2 and now_b.data.get("text") == b_text2
               and now_a.data.get("version") == "v2" and now_b.data.get("version") == "v2")
        for folder, expected in (("Factories / A", {a_id, a_spare["document_id"]}), ("Factories / B", {b_id, b_spare["document_id"]})):
            listing = await self.documents(ADM, folder)
            before = folder_before[folder]
            this_run = {d["document_id"] for d in listing if self.rid in d["filename"]}
            record("integrity", f"{folder}: no file was added or lost by the attempts, and this run's files are exactly its own",
                   {d["document_id"] for d in listing} == before and this_run == expected, f"{len(listing)} files before and after")

        # ---- Shared: both read and find it ---------------------------------------------------------------
        for who, agent in (("A", A), ("B", B)):
            read = await agent.call("read_text", document_id=s_id)
            record("shared", f"{who} reads the Shared file", read.ok and "heron registry" in read.data.get("text", ""), read.error)
            for mode in ("keyword", "hybrid", "grep"):
                query = f"grep -i {self.rid}" if mode == "grep" else f"shared heron registry beacon port Run {self.rid}"
                out, matches = await agent.find(query, mode)
                record("shared", f"{who} finds the Shared file ({mode})", out.ok and s_id in ids_of(matches), out.error)

        # ---- nobody deletes (can_delete false), not even their own file ----------------------------------
        for who, agent, own in (("A", A, (a_id, "v2")), ("B", B, (b_id, "v2")), ("A", A, (s_id, "v1")), ("B", B, (s_id, "v1"))):
            gone = await agent.call("remove_file", document_id=own[0], expected_version=own[1])
            still = await ADM.call("read_text", document_id=own[0])
            record("delete", f"{who} cannot delete {'its own' if own[0] != s_id else 'the Shared'} file (can_delete false)",
                   not gone.ok and "can_delete" in gone.error and still.ok, gone.error[:90])

        await self.auth(A, key_c, a_id)
        await self.admin(ADM, a_id, a_text2, b_id, b_text2, s_id, a_spare["document_id"], b_spare["document_id"], B_WORDS, A_WORDS)
        await self.written_by(A, B, ADM, a_id, b_id)
        await self.wait_seconds(A, A_WORDS)

    # --- parts --------------------------------------------------------------------------------------------

    async def documents(self, agent: Agent, folder: str | None = None) -> list:
        found, cursor = [], None
        for _ in range(20):
            out = await agent.job(await agent.call("list_documents", limit=100, folder=folder, cursor=cursor))
            if not out.ok:
                return found
            found += out.data.get("documents", [])
            cursor = out.data.get("next_cursor")
            if not out.data.get("has_more"):
                return found
        return found

    async def wait_indexed(self, agent: Agent, wanted: dict, timeout: float = 120, label: str = "saved files are indexed and searchable"):
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            docs = {d["document_id"]: d for d in await self.documents(agent)}
            if all(i in docs and docs[i]["version"] == v and docs[i].get("searchable") for i, v in wanted.items()):
                record("setup", label, True,
                       f"{len(wanted)} files, {timeout - (deadline - time.monotonic()):.1f} s after the last save")
                return
            await asyncio.sleep(1)
        record("setup", label, False, "timed out")

    async def isolation(self, me, agent, my_id, my_text, my_words, my_folder, their_id, their_version, their_words,
                        their_folder, adm):
        s = f"isolation {me}"
        q_theirs = " ".join(their_words) + " port"
        q_mine = " ".join(my_words) + f" port Run {self.rid}"

        def blocked(out):
            return not out.ok

        # read
        out = await agent.call("read_text", document_id=their_id)
        record(s, f"{me} cannot read_text the other Factory's file", blocked(out) and not mentions(out.error, their_words), out.error[:70])
        out = await agent.call("download", files=[{"document_id": their_id}])
        record(s, f"{me} cannot download it", got_nothing(out) and not mentions(out, their_words), (out.error or str(out.data.get("files")))[:70])
        out = await agent.call("download", files=[{"document_id": their_id, "history": True}])
        record(s, f"{me} cannot download its history", got_nothing(out), (out.error or str(out.data.get("files")))[:70])
        out = await agent.call("get_organization_history", document_id=their_id)
        record(s, f"{me} cannot see its organization history", blocked(out) or not mentions(out.data, their_words), out.error[:70])
        mine = await agent.call("read_text", document_id=my_id)
        record(s, f"{me} still reads its own file", mine.ok and mine.data.get("text") == my_text, mine.error)

        # find: every search mode, own file found (control) and the other's never
        for mode in ("keyword", "hybrid", "semantic", "answer", "grep"):
            theirs_query = f"grep -i {their_words[0]}" if mode == "grep" else q_theirs
            mine_query = f"grep -i {self.rid}" if mode == "grep" else q_mine
            out, matches = await agent.find(theirs_query, mode)
            seen = out.ok and not mentions(matches, their_words + [their_id])
            out2, own = await agent.find(mine_query, mode)
            record(s, f"{me} search[{mode}] never returns the other's file (own file found: control)",
                   seen and out2.ok and my_id in ids_of(own), f"{len(matches)} matches for the other's words, own found={my_id in ids_of(own)}")
        out, matches = await agent.find(q_theirs, "hybrid", folder=their_folder)
        record(s, f"{me} search[hybrid] with folder={their_folder!r} finds nothing", not matches or not mentions(matches, their_words), f"{len(matches)} matches")
        out = await agent.job(await agent.call("ask", query=f"which {their_words[0]} port does the {their_words[1]} use?", wait_seconds=20))
        record(s, f"{me} ask about the other's facts leaks nothing",
               out.ok and not mentions(out.data.get("matches"), their_words + [their_id]) and not mentions(out.data.get("answer"), their_words + [their_id]),
               f"answer={out.data.get('answer', {}).get('status') if out.ok else out.error}")
        out = await agent.job(await agent.call("ask", query=f"which {my_words[0]} port does the {my_words[1]} use in run {self.rid}?", wait_seconds=20))
        answer = out.data.get("answer", {}) if out.ok else {}
        port = re.search(r"port (\d+)", my_text).group(1)
        record(s, f"{me} ask about its own facts is answered from its own file",
               answer.get("status") == "answered" and my_id == answer.get("document_id") and port in answer.get("line", ""),
               f"answer={answer.get('status')}: {answer.get('line')}")
        out = await agent.call("focus", task=f"{their_words[0]} {their_words[1]} port", limit=20, wait_seconds=20)
        record(s, f"{me} focus returns nothing of the other's", out.ok and not mentions(out.data.get("documents"), their_words + [their_id]))
        out = await agent.call("focus", task=f"{my_words[0]} {my_words[1]} port Run {self.rid}", limit=20)
        record(s, f"{me} focus finds its own file (control)", out.ok and my_id in {d["document_id"] for d in out.data.get("documents", [])})
        docs = await self.documents(agent)
        record(s, f"{me} list_documents shows no file of the other's folder",
               my_id in {d["document_id"] for d in docs} and not any(d["folder"].startswith(their_folder) for d in docs), f"{len(docs)} files")
        docs = await self.documents(agent, their_folder)
        record(s, f"{me} list_documents(folder={their_folder!r}) is empty", not docs, f"{len(docs)} files")
        out = await agent.call("changed_since", since="2020-01-01T00:00:00Z", limit=200)
        versions = out.data.get("versions", [])
        record(s, f"{me} changed_since shows its own changes and none of the other's",
               out.ok and my_id in {v.get("document_id") for v in versions} and not mentions(versions, their_words + [their_id]), f"{len(versions)} versions")
        out = await agent.call("notes", status=None, limit=500)
        record(s, f"{me} notes lists its own note and none of the other's",
               out.ok and out.data.get("count", 0) >= 1 and not mentions(out.data, their_words + [their_id]), f"{out.data.get('count')} notes")
        out = await agent.call("notes", document_id=their_id, status=None)
        record(s, f"{me} notes(document_id=other's) shows nothing", (not out.ok) or (out.data.get("count", 0) == 0 and not mentions(out.data, their_words)), out.error[:70])
        out = await agent.call("conclude", document_id=their_id, version=their_version, line="x", message="x", author="smoke")
        record(s, f"{me} cannot leave a note on the other's file", blocked(out), out.error[:70])
        out = await agent.call("imagine", old=f"The {their_words[0]} ledger uses {their_words[1]} port 5523.", new="The port is 1.")
        record(s, f"{me} imagine reveals nothing of the other's", out.ok and not mentions(out.data, their_words + [their_id]) or blocked(out))

        # write
        out = await agent.call("upload_folder", folder=their_folder, request_id=str(uuid.uuid4()),
                               files=[{"relative_path": f"intruder-{self.rid}.md", "content_base64": b64("intruder")}])
        record(s, f"{me} cannot upload_folder into {their_folder!r}", blocked(out) and not mentions(out.error, their_words), out.error[:70])
        out = await agent.call("upload_folder", folder=their_folder + " / sub", request_id=str(uuid.uuid4()),
                               files=[{"relative_path": "x.md", "content_base64": b64("intruder")}])
        record(s, f"{me} cannot upload_folder into a subfolder of it", blocked(out), out.error[:70])
        out = await agent.call("upload_folder", folder=my_folder + "X", request_id=str(uuid.uuid4()),
                               files=[{"relative_path": "x.md", "content_base64": b64("trap")}])
        record(s, f"{me} cannot upload into the look-alike folder {my_folder + 'X'!r} (prefix trap)", blocked(out), out.error[:70])
        out = await agent.call("edit_text", document_id=their_id, expected_version=their_version,
                               edits=[{"old": "port", "new": "PORT"}])
        record(s, f"{me} cannot edit_text the other's file (right version given)", blocked(out) and not mentions(out.error, their_words), out.error[:70])
        out = await agent.call("remove_file", document_id=their_id, expected_version=their_version)
        record(s, f"{me} cannot remove_file the other's file", blocked(out) and not mentions(out.error, their_words), out.error[:70])

    async def auth(self, A: Agent, key_c: dict, a_id: str):
        s = "auth"
        for path, method in (("/mcp", "POST"), ("/api/progress", "GET"), ("/api/search", "POST"), ("/brain/keys", "GET")):
            reply = self.http(method, path, json={} if method == "POST" else None)
            record(s, f"no key: {method} {path} is refused with 401", reply.status_code == 401, f"HTTP {reply.status_code} {reply.text[:60]}")
        reply = self.http("POST", "/mcp", "sbk_not-a-real-key", json={})
        record(s, "a made-up key: POST /mcp is refused with 401", reply.status_code == 401, f"HTTP {reply.status_code}")
        reply = self.http("GET", "/api/progress", A.secret)
        record(s, "a Factory key on /api is refused (403)", reply.status_code == 403, f"HTTP {reply.status_code}")
        reply = self.http("GET", "/brain/keys", A.secret)
        record(s, "a Factory key on /brain/keys is refused (403)", reply.status_code == 403, f"HTTP {reply.status_code}")
        reply = self.http("GET", "/health")
        record(s, "/health needs no key", reply.status_code == 200 and reply.json().get("status") == "ready")
        # no key through a real MCP client
        try:
            async with Client(streamable_http_client(self.url + "/mcp", http_client=httpx2.AsyncClient(timeout=30))) as client:
                result = await client.call_tool("list_documents", {})
                record(s, "no key: an MCP client cannot list documents", result.is_error)
        except Exception as error:
            record(s, "no key: an MCP client cannot connect", True, f"{type(error).__name__}")
        # revoked key
        async with contextlib.AsyncExitStack() as stack:
            c = await Agent("C", self.url, key_c["key"], "factory=C").open(stack)
            before = await c.call("list_documents", limit=5)
            record(s, "a fresh key works before it is revoked", before.ok, before.error)
        revoke = self.http("DELETE", f"/brain/keys/{key_c['name']}", self.admin_token)
        record(s, "admin revokes the key", revoke.status_code == 200 and revoke.json().get("revoked_at"), f"HTTP {revoke.status_code}")
        reply = self.http("POST", "/mcp", key_c["key"], json={})
        record(s, "revoked key: POST /mcp is refused with 401", reply.status_code == 401, f"HTTP {reply.status_code}")
        try:
            async with Client(streamable_http_client(self.url + "/mcp", http_client=httpx2.AsyncClient(
                    headers={"Authorization": f"Bearer {key_c['key']}"}, timeout=30))) as client:
                result = await client.call_tool("list_documents", {})
                record(s, "revoked key: an MCP client cannot list documents", result.is_error)
        except Exception as error:
            record(s, "revoked key: an MCP client cannot connect", True, f"{type(error).__name__}")

    async def admin(self, ADM, a_id, a_text, b_id, b_text, s_id, a_spare, b_spare, b_words, a_words):
        s = "admin"
        for label, doc, text in (("A's", a_id, a_text), ("B's", b_id, b_text)):
            out = await ADM.call("read_text", document_id=doc)
            record(s, f"admin reads {label} file through MCP", out.ok and out.data.get("text") == text, out.error)
            out = await ADM.call("download", files=[{"document_id": doc}])
            data = out.data.get("files", [{}])[0] if out.ok else {}
            record(s, f"admin downloads {label} file through MCP",
                   out.ok and base64.b64decode(data.get("content_base64", "")).decode() == text, out.error)
        for label, words, doc in (("B's", b_words, b_id), ("A's", a_words, a_id)):
            for mode in ("keyword", "hybrid", "grep"):
                query = f"grep -i {self.rid}" if mode == "grep" else " ".join(words) + f" port Run {self.rid}"
                out, matches = await ADM.find(query, mode)
                record(s, f"admin finds {label} file (search {mode})", out.ok and doc in ids_of(matches))
        docs = {d["document_id"]: d for d in await self.documents(ADM)}
        record(s, "admin list_documents shows both Factories and Shared", {a_id, b_id, s_id} <= set(docs), f"{len(docs)} files")
        # UI API with the admin bearer and no Origin header
        reply = self.http("GET", "/api/document", self.admin_token, params={"id": a_id})
        record(s, "UI API: admin GET /api/document (no Origin)", reply.status_code == 200 and reply.json().get("document", {}).get("document_id") == a_id, f"HTTP {reply.status_code}")
        EVIDENCE["ui_document"] = reply.json() if reply.status_code == 200 else reply.text
        reply = self.http("GET", "/api/history", self.admin_token, params={"id": b_id})
        record(s, "UI API: admin GET /api/history of B's file", reply.status_code == 200 and len(reply.json().get("versions", [])) >= 2, f"HTTP {reply.status_code}")
        EVIDENCE["ui_history"] = reply.json() if reply.status_code == 200 else reply.text
        reply = self.http("POST", "/api/search", self.admin_token, json={"query": f"narwhal compass {self.rid}", "mode": "keyword", "limit": 50})
        record(s, "UI API: admin POST /api/search finds B's file", reply.status_code == 200 and b_id in ids_of(reply.json().get("matches", [])), f"HTTP {reply.status_code}")
        EVIDENCE["ui_search_match"] = next((m for m in reply.json().get("matches", []) if m.get("document_id") == b_id), None) if reply.status_code == 200 else None
        reply = self.http("POST", "/api/delete-document", self.admin_token, json={"document_id": a_spare, "expected_version": "v1"})
        gone = await ADM.call("read_text", document_id=a_spare)
        record(s, "UI API: admin deletes A's spare file (POST /api/delete-document)", reply.status_code == 200 and not gone.ok, f"HTTP {reply.status_code} {reply.text[:80]}")
        reply = self.http("POST", "/api/progress")  # no key on the UI API
        record(s, "UI API: still 401 without the admin token", reply.status_code in (401, 405), f"HTTP {reply.status_code}")

        # MCP writes by the admin last: the edit makes a new version that has to be indexed again.
        out = await ADM.call("edit_text", document_id=b_id, expected_version="v2", edits=[{"old": "Factory B notes", "new": "Factory B notes (checked by a person)"}])
        record(s, "admin edits B's file through MCP (v3)", out.ok and out.data.get("version") == "v3", out.error)
        out = await ADM.call("remove_file", document_id=b_spare, expected_version="v1")
        gone = await ADM.call("read_text", document_id=b_spare)
        record(s, "admin deletes B's spare file through MCP (remove_file)", out.ok and not gone.ok, out.error)

    async def written_by(self, A, B, ADM, a_id, b_id):
        s = "written_by"
        out = await ADM.call("download", files=[{"document_id": a_id, "history": True}])
        versions = out.data.get("files", [{}])[0].get("versions", []) if out.ok else []
        by_version = {v["version"]: v.get("written_by") or {} for v in versions}
        v1, v2 = by_version.get("v1", {}), by_version.get("v2", {})
        record(s, "download history: v1 written by agent writer-a of job job-a (factory A)",
               v1.get("agent") == "writer-a" and v1.get("factory") == "A" and v1.get("job", "").startswith("job-a-"), json.dumps(v1))
        record(s, "download history: v2 (edit_text) written by editor-a of a different job",
               v2.get("agent") == "editor-a" and v2.get("job", "").startswith("job-a2-") and v2.get("key") == v1.get("key"), json.dumps(v2))
        EVIDENCE["download_history_v2"] = {"document_id": a_id, "version": "v2", "written_by": v2}
        out, matches = await ADM.find(f"quokka lantern port Run {self.rid}", "hybrid")
        mine = next((m for m in matches if m["document_id"] == a_id), {})
        record(s, "search match carries written_by (editor-a)", mine.get("written_by", {}).get("agent") == "editor-a", json.dumps(mine.get("written_by")))
        EVIDENCE["search_match"] = {"document_id": a_id, "written_by": mine.get("written_by")}
        out = await ADM.call("focus", task=f"quokka lantern port Run {self.rid}", limit=20)
        item = next((d for d in out.data.get("documents", []) if d["document_id"] == a_id), {})
        record(s, "focus carries written_by", item.get("written_by", {}).get("agent") == "editor-a")
        out = await ADM.call("changed_since", since="2020-01-01T00:00:00Z", limit=200)
        item = next((v for v in out.data.get("versions", []) if v.get("document_id") == a_id and v.get("version") == "v2"), {})
        record(s, "changed_since carries written_by", item.get("written_by", {}).get("agent") == "editor-a", json.dumps(item.get("written_by")))
        EVIDENCE["changed_since"] = {k: item.get(k) for k in ("document_id", "version", "written_by")}
        out = await ADM.call("notes", document_id=a_id, status=None)
        note = (out.data.get("notes") or [{}])[0] if out.ok else {}
        record(s, "a note carries written_by", note.get("written_by", {}).get("agent") == "editor-a", json.dumps(note.get("written_by")))
        EVIDENCE["note"] = {"id": note.get("id"), "written_by": note.get("written_by")}
        doc = EVIDENCE.get("ui_document")
        if isinstance(doc, dict):
            head = doc.get("document", {}).get("written_by") or {}
            versions = {v["version"]: v.get("written_by") or {} for v in doc.get("versions", [])}
            record(s, "UI API /api/document carries written_by (document and versions)",
                   head.get("agent") == "editor-a" and versions.get("v1", {}).get("agent") == "writer-a", json.dumps(head))
            EVIDENCE["ui_document"] = {"document": {"document_id": a_id, "written_by": head}, "versions": [
                {"version": k, "written_by": v} for k, v in versions.items()]}
        hist = EVIDENCE.get("ui_history")
        if isinstance(hist, dict):
            by = {v["version"]: v.get("written_by") or {} for v in hist.get("versions", [])}
            record(s, "UI API /api/history of B's file: v1 writer-b, v2 editor-b",
                   by.get("v1", {}).get("agent") == "writer-b" and by.get("v2", {}).get("agent") == "editor-b", json.dumps(by))
            EVIDENCE["ui_history"] = {"versions": [{"version": k, "written_by": v} for k, v in by.items()]}
        out = await ADM.call("read_text", document_id=b_id)
        by_admin = await ADM.call("download", files=[{"document_id": b_id, "history": True}])
        v3 = {v["version"]: v.get("written_by") for v in by_admin.data.get("files", [{}])[0].get("versions", [])}.get("v3") or {}
        record(s, "admin edit with X-Brain-Actor: person is recorded as a person (key admin)", v3.get("person") is True and v3.get("key") == "admin", json.dumps(v3))
        EVIDENCE["admin_version"] = v3

    async def wait_seconds(self, A, words):
        s = "wait_seconds"
        before = A.job_polls
        started = time.monotonic()
        out = await A.call("search", query=" ".join(words) + f" port Run {self.rid}", mode="hybrid", wait_seconds=20)
        took = time.monotonic() - started
        data = out.data
        matches = (data.get("result") or {}).get("matches") or []
        record(s, "search(hybrid, wait_seconds=20) returns the finished job inline",
               out.ok and data.get("status") == "completed" and len(matches) >= 1,
               f"status={data.get('status')} matches={len(matches)} in {took:.2f} s")
        record(s, "no get_job polling was needed", A.job_polls == before, f"get_job calls: {A.job_polls - before}")
        EVIDENCE["wait_seconds"] = {"status": data.get("status"), "matches": len(matches), "seconds": round(took, 2), "job_id_present": bool(data.get("job_id")), "get_job_calls": A.job_polls - before}
        out = await A.call("ask", query=f"which port does the quokka protocol use in run {self.rid}?", wait_seconds=20)
        record(s, "ask(wait_seconds=20) returns the answer inline",
               out.ok and out.data.get("status") == "completed" and (out.data.get("result") or {}).get("answer", {}).get("status") == "answered",
               f"status={out.data.get('status')}")


def print_table():
    print("\n" + "=" * 100)
    section = None
    for sec, name, ok, detail in RESULTS:
        if sec != section:
            print(f"\n  {sec.upper()}")
            section = sec
        print(f"    {'PASS' if ok else 'FAIL'}  {name}")
    failed = [r for r in RESULTS if not r[2]]
    print("\n" + "=" * 100)
    print(f"{len(RESULTS) - len(failed)} passed, {len(failed)} failed, {len(RESULTS)} checks")
    for sec, name, _, detail in failed:
        print(f"  FAILED: [{sec}] {name} ({detail})")
    print("\nEvidence (written_by and wait_seconds, as returned by the server):")
    for key, value in EVIDENCE.items():
        print(f"  {key}: {json.dumps(value, default=str)[:900]}")
    return not failed


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--url", help="a running brain, e.g. http://127.0.0.1:8801")
    parser.add_argument("--admin-token-file", help="the admin token file of that brain")
    parser.add_argument("--launch", action="store_true", help="start a brain with symbiknow.brain.launcher and stop it afterwards")
    parser.add_argument("--data-dir", help="with --launch: the brain's data folder (use a temp folder)")
    parser.add_argument("--port", type=int, help="with --launch: the port (never 8765 or 8790)")
    parser.add_argument("--models-source", help="with --launch: a folder laid out like models/senses (skips the download)")
    parser.add_argument("--timeout", type=float, default=900, help="with --launch: seconds to wait for ready")
    args = parser.parse_args()

    handle = None
    if args.launch:
        if not (args.data_dir and args.port):
            parser.error("--launch needs --data-dir and --port")
        if args.port in (8765, 8790):
            parser.error("port 8765 and 8790 belong to other servers")
        from symbiknow.brain import launcher

        env = {"SYMBIKNOW_BRAIN_MODELS_SOURCE": args.models_source} if args.models_source else None
        started = time.monotonic()
        handle = launcher.start(Path(args.data_dir), port=args.port, timeout=args.timeout, env=env)
        print(f"brain ready on {handle.url} after {time.monotonic() - started:.1f} s (pid {handle.pid})", flush=True)
        url, token = handle.url, handle.admin_token
    else:
        if not (args.url and args.admin_token_file):
            parser.error("give --url and --admin-token-file, or --launch")
        url, token = args.url.rstrip("/"), Path(args.admin_token_file).read_text().strip()
    try:
        health = httpx2.get(url + "/health", timeout=10).json()
        record("setup", "GET /health says ready", health.get("status") == "ready", json.dumps(health))
        asyncio.run(Smoke(url, token).run())
    finally:
        if handle is not None:
            handle.stop()
            print("brain stopped", flush=True)
    sys.exit(0 if print_table() else 1)


if __name__ == "__main__":
    main()
