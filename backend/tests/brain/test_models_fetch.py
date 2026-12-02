import hashlib
import http.server
import json
import socket
import threading
from functools import partial
from pathlib import Path

import pytest

from symbiknow.brain import models

FILES = {
    "eyes/model.safetensors": b"E" * 5000,
    "eyes/config.json": b'{"a": 1}',
    "pointer/model.safetensors": b"P" * 3000,
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


@pytest.fixture
def tiny(monkeypatch):
    """A three-file stand-in for the real manifest, so no test moves hundreds of megabytes."""
    nested = {}
    for relative, data in FILES.items():
        name, path = relative.split("/", 1)
        nested.setdefault(name, {})[path] = digest(data)
    monkeypatch.setattr(models, "manifest", lambda: nested)
    monkeypatch.setattr(models, "sizes", lambda: {key: len(value) for key, value in FILES.items()})


def write_source(root: Path, files=FILES):
    for relative, data in files.items():
        target = root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    return root


def test_fetch_from_local_folder_and_verify(tiny, tmp_path):
    source = write_source(tmp_path / "source")
    root = tmp_path / "data" / "models" / "senses"
    progress = models.ensure_models(root, source=str(source))
    for relative, data in FILES.items():
        assert (root / relative).read_bytes() == data
    assert (root / "manifest.json").read_bytes() == (models.HERE / "models_manifest.json").read_bytes()
    assert models.is_complete(root) is True
    snap = progress.snapshot()
    assert snap["done_bytes"] == snap["total_bytes"] == sum(map(len, FILES.values()))
    assert snap["files_done"] == snap["files_total"] == 3
    assert not list(root.rglob("*.part"))


def test_bad_hash_is_rejected_and_nothing_is_kept(tiny, tmp_path):
    source = write_source(tmp_path / "source", {**FILES, "pointer/model.safetensors": b"X" * 3000})
    root = tmp_path / "senses"
    waits = []
    with pytest.raises(models.ModelFetchError, match="does not match the manifest"):
        models.ensure_models(root, source=str(source), attempts=2, wait=waits.append)
    assert not (root / "pointer/model.safetensors").exists()
    assert not list(root.rglob("*.part"))
    assert len(waits) == 1  # one retry between two attempts


def test_missing_source_file_fails_without_retries(tiny, tmp_path):
    source = write_source(tmp_path / "source", {"eyes/config.json": FILES["eyes/config.json"]})
    waits = []
    with pytest.raises(models.ModelFetchError, match="is missing"):
        models.ensure_models(tmp_path / "senses", source=str(source), attempts=4, wait=waits.append)
    assert waits == []


def test_second_run_downloads_nothing(tiny, tmp_path):
    source = write_source(tmp_path / "source")
    root = tmp_path / "senses"
    models.ensure_models(root, source=str(source))
    (tmp_path / "source" / "eyes/model.safetensors").unlink()  # a re-fetch would now fail
    models.ensure_models(root, source=str(source))


def test_a_corrupt_installed_file_is_replaced(tiny, tmp_path):
    source = write_source(tmp_path / "source")
    root = tmp_path / "senses"
    models.ensure_models(root, source=str(source))
    (root / "eyes/config.json").write_bytes(b"tampered")
    models.ensure_models(root, source=str(source))
    assert (root / "eyes/config.json").read_bytes() == FILES["eyes/config.json"]


def test_an_interrupted_download_resumes_from_the_part_file(tiny, tmp_path):
    source = write_source(tmp_path / "source")
    root = tmp_path / "senses"
    part = root / "eyes/model.safetensors.part"
    part.parent.mkdir(parents=True)
    part.write_bytes(FILES["eyes/model.safetensors"][:1234])
    progress = models.ensure_models(root, source=str(source))
    assert (root / "eyes/model.safetensors").read_bytes() == FILES["eyes/model.safetensors"]
    assert progress.snapshot()["done_bytes"] == sum(map(len, FILES.values()))


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    """Serves a folder, honouring Range, and counting requests; paths in `missing` answer 404."""
    requests: list = []
    missing: set = set()
    honour_range = True

    def log_message(self, *args):
        pass

    def do_GET(self):
        type(self).requests.append((self.path, self.headers.get("Range")))
        if self.path.lstrip("/") in type(self).missing:
            self.send_error(404)
            return
        path = Path(self.translate_path(self.path))
        data = path.read_bytes()
        start = 0
        header = self.headers.get("Range")
        if header and type(self).honour_range:
            start = int(header.split("=")[1].rstrip("-"))
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{len(data) - 1}/{len(data)}")
        else:
            self.send_response(200)
        self.send_header("Content-Length", str(len(data) - start))
        self.end_headers()
        self.wfile.write(data[start:])


@pytest.fixture
def web(tmp_path):
    source = write_source(tmp_path / "web")
    RangeHandler.requests, RangeHandler.missing, RangeHandler.honour_range = [], set(), True
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(RangeHandler, directory=str(source)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()


def test_fetch_over_http_resumes_with_a_range_request(tiny, tmp_path, web):
    root = tmp_path / "senses"
    part = root / "eyes/model.safetensors.part"
    part.parent.mkdir(parents=True)
    part.write_bytes(FILES["eyes/model.safetensors"][:1000])
    models.ensure_models(root, source=web)
    assert (root / "eyes/model.safetensors").read_bytes() == FILES["eyes/model.safetensors"]
    assert ("/eyes/model.safetensors", "bytes=1000-") in RangeHandler.requests


def test_fetch_over_http_when_the_server_ignores_ranges(tiny, tmp_path, web):
    RangeHandler.honour_range = False
    root = tmp_path / "senses"
    part = root / "eyes/model.safetensors.part"
    part.parent.mkdir(parents=True)
    part.write_bytes(FILES["eyes/model.safetensors"][:1000])
    models.ensure_models(root, source=web)
    assert (root / "eyes/model.safetensors").read_bytes() == FILES["eyes/model.safetensors"]


def test_http_404_is_permanent(tiny, tmp_path, web):
    RangeHandler.missing = {"pointer/model.safetensors"}
    waits = []
    with pytest.raises(models.ModelFetchError, match="HTTP 404"):
        models.ensure_models(tmp_path / "senses", source=web, attempts=5, wait=waits.append)
    assert waits == []


def test_environment_variable_picks_the_source(tiny, tmp_path, monkeypatch):
    source = write_source(tmp_path / "source")
    monkeypatch.setenv(models.ENV_SOURCE, str(source))
    models.ensure_models(tmp_path / "senses")
    assert (tmp_path / "senses/pointer/model.safetensors").exists()


def test_default_source_is_pinned_to_a_commit():
    assert len(models.PIN_COMMIT) == 40
    assert models.PIN_COMMIT in models.DEFAULT_SOURCE and models.DEFAULT_SOURCE.startswith("https://")


def test_shipped_manifest_matches_the_repository_and_sizes_cover_it():
    shipped = models.manifest()
    repo = Path(__file__).resolve().parents[3] / "models/senses/manifest.json"
    if repo.exists():
        assert shipped == json.loads(repo.read_text())
    expected = {f"{name}/{path}" for name, files in shipped.items() for path in files}
    assert set(models.sizes()) == expected
    assert models.total_bytes() == sum(models.sizes().values()) > 400_000_000


class DroppingHandler(RangeHandler):
    """Like RangeHandler, but the first `drops` requests for `victim` send half the body and cut the connection."""
    victim = ""
    drops = 1

    def do_GET(self):
        cls = type(self)
        if self.path.lstrip("/") != cls.victim or cls.drops <= 0:
            return super().do_GET()
        cls.drops -= 1
        cls.requests.append((self.path, self.headers.get("Range")))
        data = Path(self.translate_path(self.path)).read_bytes()
        start = int(self.headers["Range"].split("=")[1].rstrip("-")) if self.headers.get("Range") else 0
        body = data[start:]
        self.send_response(206 if start else 200)
        if start:
            self.send_header("Content-Range", f"bytes {start}-{len(data) - 1}/{len(data)}")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body[: len(body) // 2])
        self.wfile.flush()
        self.connection.shutdown(socket.SHUT_RDWR)  # the rest never arrives
        self.close_connection = True


@pytest.fixture
def dropping(tmp_path):
    source = write_source(tmp_path / "web")
    DroppingHandler.requests, DroppingHandler.missing, DroppingHandler.honour_range = [], set(), True
    DroppingHandler.victim, DroppingHandler.drops = "eyes/model.safetensors", 1
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(DroppingHandler, directory=str(source)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()


def test_a_connection_cut_halfway_is_retried_with_a_range_request(tiny, tmp_path, dropping):
    root = tmp_path / "senses"
    waits = []
    progress = models.ensure_models(root, source=dropping, wait=waits.append)
    data = FILES["eyes/model.safetensors"]
    assert (root / "eyes/model.safetensors").read_bytes() == data
    assert not list(root.rglob("*.part"))
    requests = [r for r in DroppingHandler.requests if r[0] == "/eyes/model.safetensors"]
    assert requests[0][1] is None  # the first request starts at zero and is cut
    resumed = int(requests[1][1].removeprefix("bytes=").rstrip("-"))
    assert 0 < resumed < len(data)  # the retry asks only for the rest
    assert len(waits) == 1
    snapshot = progress.snapshot()
    assert snapshot["done_bytes"] == snapshot["total_bytes"] == sum(map(len, FILES.values()))  # no byte counted twice


def test_when_every_attempt_is_cut_a_restart_resumes_from_the_part_file(tiny, tmp_path, dropping):
    root = tmp_path / "senses"
    DroppingHandler.drops = 100  # the network stays bad for the whole first run
    with pytest.raises(models.ModelFetchError, match="eyes/model.safetensors"):
        models.ensure_models(root, source=dropping, attempts=3, wait=lambda seconds: None)
    part = root / "eyes/model.safetensors.part"
    kept = part.stat().st_size
    assert 0 < kept < len(FILES["eyes/model.safetensors"])  # the half that arrived is kept, never thrown away
    DroppingHandler.drops, DroppingHandler.requests = 0, []  # the network is back; this is the restart
    models.ensure_models(root, source=dropping)
    assert (root / "eyes/model.safetensors").read_bytes() == FILES["eyes/model.safetensors"]
    assert DroppingHandler.requests[0] == ("/eyes/model.safetensors", f"bytes={kept}-")
