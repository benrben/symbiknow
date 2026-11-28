import threading

import pytest
from starlette.applications import Starlette
from starlette.routing import Route
from starlette.testclient import TestClient

from symbiknow.brain import models, runtime


@pytest.fixture(autouse=True)
def fresh_state(monkeypatch):
    # start_model_fetch() does os.environ.setdefault("SYMBIKNOW_SENSES_DIR", ...). Without a recorded original value
    # monkeypatch cannot undo that, and every later real-model test then looked for models in a deleted tmp folder.
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", "placeholder")
    monkeypatch.delenv("SYMBIKNOW_SENSES_DIR")
    runtime.STATE.reset()
    yield
    runtime.STATE.reset()


def test_loading_then_ready_shapes():
    runtime.STATE.progress = models.Progress()
    body = runtime.STATE.health()
    assert body["status"] == "loading_models" and body["phase"] == "downloading_models"
    assert body["version"] == runtime.package_version()
    assert set(body["progress"]) == {"done_bytes", "total_bytes", "file", "files_done", "files_total"}
    runtime.STATE.models_ready.set()
    assert runtime.STATE.health()["phase"] == "warming_up"
    runtime.warm_finished()
    body = runtime.STATE.health()
    assert body["status"] == "ready" and "progress" not in body and "error" not in body


def test_error_state_carries_the_message():
    runtime.warm_finished("Eyes text search failed to load: boom")
    body = runtime.STATE.health()
    assert body["status"] == "error" and "boom" in body["error"]


def test_wait_for_models_returns_on_ready_error_and_stop():
    stop = threading.Event()
    runtime.STATE.models_ready.set()
    assert runtime.wait_for_models(stop) is True
    runtime.STATE.reset()
    runtime.STATE.fail("download failed")
    assert runtime.wait_for_models(stop) is False
    runtime.STATE.reset()
    stop.set()
    assert runtime.wait_for_models(stop) is False


def test_start_model_fetch_runs_once_and_becomes_ready(tmp_path, monkeypatch):
    calls = []

    def fake(root, progress=None, **_):
        calls.append(root)

    monkeypatch.setattr(models, "ensure_models", fake)
    monkeypatch.delenv("SYMBIKNOW_SENSES_DIR", raising=False)
    runtime.start_model_fetch(tmp_path)
    runtime.start_model_fetch(tmp_path)
    assert runtime.STATE.models_ready.wait(5)
    assert calls == [tmp_path / "models" / "senses"]
    assert (tmp_path / "models/senses/manifest.json").is_file()
    monkeypatch.delenv("SYMBIKNOW_SENSES_DIR", raising=False)


def test_failed_download_sets_error(tmp_path, monkeypatch):
    def fail(root, progress=None, **_):
        raise models.ModelFetchError("no network")

    monkeypatch.setattr(models, "ensure_models", fail)
    monkeypatch.delenv("SYMBIKNOW_SENSES_DIR", raising=False)
    runtime.start_model_fetch(tmp_path)
    runtime.STATE.thread.join(5)
    body = runtime.STATE.health()
    assert body["status"] == "error" and "no network" in body["error"]
    monkeypatch.delenv("SYMBIKNOW_SENSES_DIR", raising=False)


def test_health_route_answers_loopback_only():
    from symbiknow.api import http

    app = Starlette(routes=[Route("/health", http.brain_health)])
    app.add_middleware(http.LocalProtection)
    client = TestClient(app, base_url="http://127.0.0.1:8790")
    response = client.get("/health")
    assert response.status_code == 200 and response.json()["status"] == "loading_models"
    outside = TestClient(app, base_url="http://example.com")
    assert outside.get("/health").status_code == 403
