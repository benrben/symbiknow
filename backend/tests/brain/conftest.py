"""Brain-mode fixtures: an isolated temporary library, keys per Factory, and documents saved the way agents save them."""

import base64
import time
import uuid
from dataclasses import dataclass

import pytest

from symbiknow.api import mcp as server
from symbiknow.brain import access, keys
from symbiknow.ingestion import service as ingestion
from symbiknow.library import storage
from symbiknow.search import index as search
from tests.search.test_search import FixtureEmbedder

ADMIN_TOKEN = "admin-token-for-tests"


def b64(text):
    return base64.b64encode(text.encode()).decode()


@dataclass
class Brain:
    root: object
    token_file: object

    def admin(self, actor="person"):
        return access.Principal(access.ADMIN, admin=True, actor=actor)

    def key(self, name, read=(), write=(), can_delete=False, actor=None):
        """Create a key and return (principal, secret); the principal carries the scopes the server would resolve."""
        created = keys.create(self.root, name, list(read), list(write), can_delete)
        principal = access.Principal(name, False, tuple(created["read_folders"]), tuple(created["write_folders"]),
                                     can_delete, actor)
        return principal, created["key"]

    def run_jobs(self, *, limit=50):
        """Process queued jobs on this thread, as the principal each job recorded."""
        for _ in range(limit):
            if not server.application().jobs.process_one():
                return

    def put(self, folder, name, text, *, by=None):
        """Save a text file into a folder through the upload_folder tool, then index it with the fixture embedder."""
        by = by or self.admin()
        with access.use(by):
            started = server.submit_upload_folder(
                folder, [{"relative_path": name, "content_base64": b64(text)}], str(uuid.uuid4()))
            self.run_jobs()
            done = server.get_job(started["job_id"])
        assert done["status"] == "completed", done
        saved = done["result"]["files"][0]
        assert saved["stored"] and saved["folder_assigned"], saved
        meta = storage.read_metadata(self.root, saved["document_id"])
        content, _ = storage.read_file(self.root, saved["document_id"])
        assert ingestion.index_document(self.root, meta, content, FixtureEmbedder())["status"] == "indexed"
        return meta


@pytest.fixture
def brain(tmp_path, monkeypatch):
    token_file = tmp_path / "admin.token"
    token_file.write_text(ADMIN_TOKEN)
    data = tmp_path / "data"
    monkeypatch.setenv("SYMBIKNOW_BRAIN", "1")
    monkeypatch.setenv("SYMBIKNOW_BRAIN_ADMIN_TOKEN_FILE", str(token_file))
    monkeypatch.setenv("SYMBIKNOW_WARMUP", "0")
    monkeypatch.setattr(server, "DATA_DIR", data)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    monkeypatch.setattr(search, "get_embedder", lambda: FixtureEmbedder())
    monkeypatch.setattr(ingestion, "get_embedder", lambda: FixtureEmbedder())
    server.stop.clear()
    storage.init_storage(data)
    server.application()
    return Brain(data, token_file)


ACTOR = "factory=fa; job=j1; agent=writer"


@dataclass
class Library:
    brain: Brain
    ka: object      # Factory A: reads Shared, writes Factories / A
    kb: object      # Factory B: reads Shared, writes Factories / B
    admin: object
    docs: dict
    url: str = ""


@pytest.fixture
def library(brain, monkeypatch):
    """Factory A, Factory B, Shared, a prefix-trap folder (Factories / AB) and one Unfiled document."""
    import re

    from symbiknow import senses
    from symbiknow.senses import changes

    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setattr(senses, "available", lambda name: name == "change")
    monkeypatch.setattr(senses, "change_scores", lambda pairs, filename=None: [
        4.0 if re.findall(r"\d+", o) != re.findall(r"\d+", n) else -3.0 for o, n in pairs])
    ka, _ = brain.key("fa", read=["Shared"], write=["Factories / A"], actor=ACTOR)
    kb, _ = brain.key("fb", read=["Shared"], write=["Factories / B"], actor="factory=fb; agent=other")
    admin = brain.admin()
    docs = {}

    def add(name, folder, filename, text, by):
        meta = brain.put(folder, filename, text, by=by)
        changes.record_version(brain.root, meta, [text])
        docs[name] = meta

    add("a1", "Factories / A", "alpha.md", "# Alpha\nThe cat in Factory A listens on port 8001.\n", ka)
    add("a2", "Factories / A / sub", "deep.md", "# Deep\nThe cat sleeps deep inside Factory A.\n", ka)
    add("ab", "Factories / AB", "trap.md", "# Trap\nThe cat in the prefix trap listens on port 8002.\n", admin)
    for number in range(3):
        add(f"b{number}", "Factories / B", f"beta{number}.md", f"# Beta {number}\ncat cat cat Factory B cat {number}.\n", kb)
    add("s1", "Shared", "shared.md", "# Shared\nThe shared cat listens on port 8003.\n", admin)
    unfiled = storage.save_file(brain.root, b"The unfiled cat.", "unfiled.md")
    server.application().transfers._register_metadata(unfiled)
    ingestion.index_document(brain.root, unfiled, b"The unfiled cat.", FixtureEmbedder())
    docs["u1"] = unfiled
    return Library(brain, ka, kb, admin, docs)


@pytest.fixture
def served(library, monkeypatch):
    """The brain app on a real loopback port (uvicorn in a thread, shared library, fixture embedder)."""
    import socket
    import threading

    import uvicorn

    from symbiknow.api import http as ui
    from symbiknow.brain import runtime

    monkeypatch.setattr(runtime, "start_model_fetch", lambda data_dir: None)  # never download models in a test
    runtime.STATE.reset()
    runtime.STATE.models_ready.set()
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    web = uvicorn.Server(uvicorn.Config(ui.create_app(), host="127.0.0.1", port=port, log_level="warning"))
    thread = threading.Thread(target=web.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 20
    while not web.started and thread.is_alive() and time.monotonic() < deadline:
        time.sleep(0.02)
    assert web.started
    library.url = f"http://127.0.0.1:{port}"
    yield library
    web.should_exit = True
    thread.join(timeout=20)
    runtime.STATE.reset()
