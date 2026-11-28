"""The brain over real HTTP: bearer auth, the key admin API, concurrent sessions, the UI API and wait_seconds."""

import asyncio
import uuid

import httpx2
import pytest
from mcp import Client
from mcp.client.streamable_http import streamable_http_client
from starlette.testclient import TestClient

from symbiknow.api import http as ui
from symbiknow.brain import keys

from .conftest import ADMIN_TOKEN, b64

ADMIN = {"Authorization": f"Bearer {ADMIN_TOKEN}"}


def session(url, secret, actor=None):
    headers = {"Authorization": f"Bearer {secret}"}
    if actor:
        headers["X-Brain-Actor"] = actor
    return Client(streamable_http_client(url + "/mcp", http_client=httpx2.AsyncClient(headers=headers, timeout=60)))


async def call(client, name, arguments=None):
    result = await client.call_tool(name, arguments or {})
    if result.is_error:
        return {"error": result.content[0].text}
    return result.structured_content


def create_key(url, **body):
    reply = httpx2.post(url + "/brain/keys", json=body, headers=ADMIN)
    assert reply.status_code == 201, reply.text
    return reply.json()


# --- the key admin API ------------------------------------------------------------------------------------------


def test_admin_api_shapes_and_errors(served):
    url = served.url
    created = create_key(url, name="acme", read_folders=["Shared"], write_folders=["Factories / Acme"])
    assert set(created) == {"name", "key", "read_folders", "write_folders", "can_delete", "created_at"}
    assert created["can_delete"] is False and created["key"].startswith("sbk_")

    listed = httpx2.get(url + "/brain/keys", headers=ADMIN).json()["keys"]
    acme = next(k for k in listed if k["name"] == "acme")
    assert "key" not in acme and acme["revoked_at"] is None and acme["write_folders"] == ["Factories / Acme"]

    assert httpx2.post(url + "/brain/keys", json={"name": "acme"}, headers=ADMIN).status_code == 409
    assert httpx2.post(url + "/brain/keys", json={"name": "bad/name"}, headers=ADMIN).status_code == 400
    assert httpx2.post(url + "/brain/keys", json={"name": "x", "extra": 1}, headers=ADMIN).status_code == 400
    assert httpx2.post(url + "/brain/keys", content=b"not json", headers=ADMIN).status_code == 400

    # No token, a wrong token, and a key (not the admin) cannot use the admin API.
    assert httpx2.get(url + "/brain/keys").status_code == 401
    assert httpx2.get(url + "/brain/keys", headers={"Authorization": "Bearer nope"}).status_code == 401
    forbidden = httpx2.get(url + "/brain/keys", headers={"Authorization": "Bearer " + created["key"]})
    assert forbidden.status_code == 403 and "error" in forbidden.json()

    assert httpx2.delete(url + "/brain/keys/nobody", headers=ADMIN).status_code == 404
    revoked = httpx2.delete(url + "/brain/keys/acme", headers=ADMIN)
    assert revoked.status_code == 200 and revoked.json()["name"] == "acme" and revoked.json()["revoked_at"]
    mcp = httpx2.post(url + "/mcp", headers={"Authorization": "Bearer " + created["key"]}, json={})
    assert mcp.status_code == 401 and mcp.json() == {"error": "A valid Authorization: Bearer key is required"}


def test_admin_api_refuses_a_client_that_is_not_loopback(library, monkeypatch):
    from symbiknow.brain import runtime

    monkeypatch.setattr(runtime, "start_model_fetch", lambda data_dir: None)
    app = ui.create_app()
    remote = TestClient(app, base_url="http://127.0.0.1", client=("10.1.2.3", 5000))
    local = TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 5000))
    assert remote.get("/brain/keys", headers=ADMIN).status_code == 403
    assert remote.get("/api/progress", headers=ADMIN).status_code == 403
    assert local.get("/brain/keys", headers=ADMIN).status_code == 200
    # The host check of LocalProtection still applies to the admin token.
    assert local.get("/brain/keys", headers=dict(ADMIN, Host="evil.example")).status_code == 403
    assert local.get("/health").status_code in (200, 503)  # open: no bearer needed


# --- UI API for the admin proxy ---------------------------------------------------------------------------------


def test_ui_api_takes_the_admin_bearer_instead_of_the_browser_check(library, monkeypatch):
    from symbiknow.brain import runtime

    monkeypatch.setattr(runtime, "start_model_fetch", lambda data_dir: None)
    client = TestClient(ui.create_app(), base_url="http://127.0.0.1", client=("127.0.0.1", 5000))
    key = create_key_local(client)
    doc = library.docs["a1"]["document_id"]
    # No bearer: 401. A key: 403 (keys use MCP only). Admin bearer, no Origin, no x-symbiknow-ui: allowed.
    assert client.get("/api/progress").status_code == 401
    assert client.post("/api/search", json={"query": "x"}).status_code == 401  # no bearer: 401, not a browser-origin 403
    assert client.post("/api/search", json={"query": "x"}, headers={"Authorization": "Bearer " + key}).status_code == 403
    assert client.get("/api/progress", headers={"Authorization": "Bearer " + key}).status_code == 403
    assert client.post("/api/statuses", json={"document_ids": [doc]}, headers={"Origin": "http://127.0.0.1",
                                                                              "X-Symbiknow-UI": "1"}).status_code == 401
    posted = client.post("/api/statuses", json={"document_ids": [doc]}, headers=ADMIN)
    assert posted.status_code == 200 and doc in posted.json()["documents"]
    # A proxy may forward the browser's own Origin; the admin bearer still passes.
    assert client.post("/api/statuses", json={"document_ids": [doc]},
                       headers=dict(ADMIN, Origin="http://localhost:3000")).status_code == 200

    history = client.get("/api/history", params={"id": doc}, headers=dict(ADMIN, **{"X-Brain-Actor": "person"})).json()
    writer = history["versions"][0]["written_by"]
    assert writer["key"] == "fa" and writer["factory"] == "fa" and writer["job"] == "j1" and writer["agent"] == "writer"
    document = client.get("/api/document", params={"id": doc}, headers=ADMIN).json()
    assert document["document"]["written_by"]["key"] == "fa"
    assert document["versions"][0]["written_by"]["key"] == "fa"
    found = client.post("/api/search", json={"query": "port", "mode": "keyword"}, headers=ADMIN).json()
    assert {m["written_by"]["key"] for m in found["matches"] if m["document_id"] == doc} == {"fa"}

    # An admin edit through the UI API records who made it.
    done = client.post("/api/describe", json={"document_id": doc, "expected_version": "v1", "description": "x"}, headers=ADMIN)
    assert done.status_code == 400  # not an image; the route is reachable and authorised
    assert client.delete("/api/progress", headers=ADMIN).status_code in (404, 405)


def create_key_local(client):
    reply = client.post("/brain/keys", json={"name": "ui-key", "read_folders": ["Shared"]}, headers=ADMIN)
    assert reply.status_code == 201
    return reply.json()["key"]


# --- the principal reaches tools over streamable HTTP -------------------------------------------------------------


def test_two_keys_two_concurrent_sessions_are_enforced_independently(served):
    url = served.url
    ka = create_key(url, name="http-a", read_folders=["Shared"], write_folders=["Factories / A"])["key"]
    kb = create_key(url, name="http-b", read_folders=["Shared"], write_folders=["Factories / B"])["key"]
    a_docs = {served.docs[n]["document_id"] for n in ("a1", "a2")}
    b_docs = {served.docs[n]["document_id"] for n in ("b0", "b1", "b2")}
    shared = served.docs["s1"]["document_id"]

    async def worker(secret, own, other, folder, rounds=6):
        async with session(url, secret, actor="agent=w") as client:
            for _ in range(rounds):
                found = await call(client, "search", {"query": "cat", "mode": "keyword", "limit": 100})
                assert {m["document_id"] for m in found["matches"]} == own | {shared}
                forbidden = await call(client, "download", {"files": [{"document_id": sorted(other)[0]}]})
                assert "content_base64" not in forbidden["files"][0]
                assert (await call(client, "read_text", {"document_id": sorted(other)[0]}))["error"]
                assert (await call(client, "list_skills"))["skills"]  # a sync tool in a worker thread sees the principal
                saved = await call(client, "upload_folder", {"folder": folder, "request_id": str(uuid.uuid4()), "wait_seconds": 15,
                                                            "files": [{"relative_path": f"n{_}.md", "content_base64": b64("# n\ntext")}]})
                assert saved["status"] == "completed" and saved["result"]["files"][0]["stored"]
                refused = await call(client, "upload_folder", {"folder": "Factories / A" if folder.endswith("B") else "Factories / B",
                                                              "request_id": str(uuid.uuid4()),
                                                              "files": [{"relative_path": "x.md", "content_base64": b64("x")}]})
                assert "cannot write to folder" in refused["error"]
                await asyncio.sleep(0)

    async def run():
        async with session(url, ADMIN_TOKEN) as admin:
            await asyncio.gather(worker(ka, a_docs, b_docs, "Factories / A"), worker(kb, b_docs, a_docs, "Factories / B"))
            everything = await call(admin, "search", {"query": "cat", "mode": "keyword", "limit": 100})
            assert len(everything["matches"]) == 8
            mine = await call(admin, "list_jobs", {"limit": 100})
            assert mine["jobs"]

    asyncio.run(run())


def test_requests_without_a_valid_key_are_refused_and_revocation_is_immediate(served):
    url = served.url
    secret = create_key(url, name="short-lived", read_folders=["Shared"])["key"]

    async def run():
        async with session(url, secret) as client:
            assert (await call(client, "list_skills"))["skills"]
            assert httpx2.delete(url + "/brain/keys/short-lived", headers=ADMIN).status_code == 200
            with pytest.raises(Exception):
                await call(client, "list_skills")  # same open session, key now revoked: refused at once
        with pytest.raises(Exception):
            async with session(url, "sbk_wrong") as client:
                await call(client, "list_skills")
        with pytest.raises(Exception):
            async with Client(url + "/mcp") as client:
                await call(client, "list_skills")

    asyncio.run(run())
    assert httpx2.post(url + "/mcp", json={}).status_code == 401
    assert keys.authenticate(served.brain.root, secret) is None


def test_wait_seconds_returns_the_finished_job_inline(served):
    url = served.url
    secret = create_key(url, name="waiter", read_folders=["Shared"], write_folders=["Factories / W"])["key"]

    async def run():
        async with session(url, secret, actor="factory=fw; job=j9; agent=scribe") as client:
            upload = {"folder": "Factories / W", "request_id": str(uuid.uuid4()),
                      "files": [{"relative_path": "w.md", "content_base64": b64("# W\nThe waiting cat.")}]}
            quick = await call(client, "upload_folder", dict(upload, request_id=str(uuid.uuid4())))
            assert set(quick) == {"job_id", "status"} and quick["status"] in ("queued", "running", "completed")
            inline = await call(client, "upload_folder", dict(upload, wait_seconds=20))
            assert inline["status"] == "completed" and inline["result"]["files"][0]["stored"]
            document_id = inline["result"]["files"][0]["document_id"]
            polled = await call(client, "get_job", {"job_id": inline["job_id"]})
            assert polled["status"] == "completed" and polled["result"]["complete"] is True

            # Chunked upload of an update: the final chunk's commit comes back inline per file.
            read = await call(client, "read_text", {"document_id": document_id})
            body = b"# W\nThe waiting cat, edited."
            import hashlib
            update = await call(client, "upload", {"wait_seconds": 20, "files": [{
                "filename": "w.md", "content_base64": base64_of(body), "document_id": document_id,
                "expected_version": read["version"], "request_id": str(uuid.uuid4()), "offset": 0,
                "total_size": len(body), "sha256": hashlib.sha256(body).hexdigest(), "final": True}]})
            entry = update["files"][0]
            assert entry["status"] == "completed" and entry["stored"] is True and entry["version"] == "v2"
            assert entry["written_by"]["agent"] == "scribe" and entry["written_by"]["job"] == "j9"

            indexed = {"query": "waiting cat", "mode": "hybrid", "limit": 5, "wait_seconds": 20}
            for _ in range(60):  # the worker indexes the new version; poll with waits, never a spin
                answer = await call(client, "search", indexed)
                mine = [m for m in answer.get("result", {}).get("matches", []) if m["document_id"] == document_id]
                if mine and mine[0]["version"] == "v2":
                    break
                await asyncio.sleep(0.25)
            assert answer["status"] == "completed" and mine and mine[0]["written_by"]["key"] == "waiter"
            asked = await call(client, "ask", {"query": "waiting cat", "limit": 5, "wait_seconds": 20})
            assert asked["status"] == "completed" and asked["result"]["matches"]
            assert (await call(client, "focus", {"task": "waiting cat", "wait_seconds": 5}))["documents"]
            assert "error" in await call(client, "search", {"query": "x", "mode": "hybrid", "wait_seconds": 26})

    asyncio.run(run())


def base64_of(data):
    import base64
    return base64.b64encode(data).decode()


READ_ONLY_TOOLS = {"search", "ask", "get_job", "download", "download_folder", "list_jobs", "focus", "notes", "imagine",
                   "changed_since", "list_documents", "read_text", "get_taxonomy", "get_organization_history",
                   "list_skills", "read_skill"}
WRITE_TOOLS = {"upload", "upload_folder", "edit_text", "describe", "conclude", "check_note", "remove_file"}


def test_read_only_tools_are_exactly_the_pure_reads(served):
    async def run():
        async with session(served.url, ADMIN_TOKEN) as client:
            return (await client.list_tools()).tools

    tools = {tool.name: tool for tool in asyncio.run(run())}
    assert set(tools) == READ_ONLY_TOOLS | WRITE_TOOLS
    # Factory Anything gives a read-only agent only readOnlyHint=true tools; no annotation counts as a write.
    assert {n for n, t in tools.items() if t.annotations and t.annotations.read_only_hint is True} == READ_ONLY_TOOLS
    for name in WRITE_TOOLS:
        assert tools[name].annotations is not None and tools[name].annotations.read_only_hint is False, name
    assert tools["remove_file"].annotations.destructive_hint is True
    assert all(tools[n].annotations.destructive_hint is False for n in WRITE_TOOLS - {"remove_file"})
