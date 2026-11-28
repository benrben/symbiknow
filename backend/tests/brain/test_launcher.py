import os
import stat
import subprocess
import sys
import textwrap
import time
from pathlib import Path

import pytest
from filelock import FileLock

from symbiknow.brain import cli, launcher
from symbiknow.brain.token import ensure_token_file

FAKE = textwrap.dedent('''
    import http.server, json, sys, time
    port, mode = int(sys.argv[1]), sys.argv[2]
    started = time.monotonic()
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if mode == "error": body = {"status": "error", "error": "models could not be fetched"}
            elif mode == "never" or time.monotonic() - started < 0.6: body = {"status": "loading_models"}
            else: body = {"status": "ready", "version": "0"}
            data = json.dumps(body).encode()
            self.send_response(200); self.send_header("Content-Length", str(len(data))); self.end_headers()
            self.wfile.write(data)
    http.server.HTTPServer(("127.0.0.1", port), Handler).serve_forever()
''')


def free_port():
    import socket

    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def fake_command(tmp_path, port, mode):
    script = tmp_path / "fake_server.py"
    script.write_text(FAKE)
    return [sys.executable, str(script), str(port), mode]


def test_token_file_is_created_private_and_reused(tmp_path):
    path = tmp_path / "sub" / "token"
    first = ensure_token_file(path)
    assert len(first) >= 40
    assert stat.S_IMODE(path.stat().st_mode) == 0o600
    assert ensure_token_file(path) == first
    path.write_text("")
    with pytest.raises(ValueError):
        ensure_token_file(path)


def test_start_waits_for_ready_and_stop_ends_only_its_process(tmp_path):
    port = free_port()
    seen = []
    brain = launcher.start(tmp_path / "data", port=port, admin_token_file=tmp_path / "token", timeout=20,
                           command=fake_command(tmp_path, port, "ok"), on_progress=seen.append)
    try:
        assert brain.url == f"http://127.0.0.1:{port}" and brain.mcp_url.endswith(f":{port}/mcp")
        assert brain.admin_token == (tmp_path / "token").read_text().strip()
        assert brain.health()["status"] == "ready"
        assert seen[0]["status"] == "loading_models" and seen[-1]["status"] == "ready"
        assert brain.running()
    finally:
        brain.stop()
    assert not brain.running()
    assert brain.health() is None
    brain.stop()  # stopping twice is harmless


def test_start_raises_with_log_tail_when_the_server_exits(tmp_path):
    port = free_port()
    command = [sys.executable, "-c", "import sys; print('boom: lock held'); sys.exit(3)"]
    with pytest.raises(launcher.BrainStartError, match=r"(?s)code 3.*boom: lock held"):
        launcher.start(tmp_path / "data", port=port, admin_token_file=tmp_path / "t", timeout=20, command=command)


def test_start_raises_when_health_reports_error_and_stops_the_server(tmp_path):
    port = free_port()
    with pytest.raises(launcher.BrainStartError, match="models could not be fetched"):
        launcher.start(tmp_path / "data", port=port, admin_token_file=tmp_path / "t", timeout=20,
                       command=fake_command(tmp_path, port, "error"))
    time.sleep(0.3)
    import socket

    with socket.socket() as probe:
        assert probe.connect_ex(("127.0.0.1", port)) != 0


def test_start_times_out_and_cleans_up(tmp_path):
    port = free_port()
    started = time.monotonic()
    with pytest.raises(launcher.BrainStartError, match="not ready after"):
        launcher.start(tmp_path / "data", port=port, admin_token_file=tmp_path / "t", timeout=1.5,
                       command=fake_command(tmp_path, port, "never"))
    assert time.monotonic() - started < 15


def test_start_refuses_a_busy_port(tmp_path):
    import socket

    with socket.socket() as busy:
        busy.bind(("127.0.0.1", 0))
        busy.listen()
        with pytest.raises(launcher.BrainStartError, match="already in use"):
            launcher.start(tmp_path / "data", port=busy.getsockname()[1], timeout=1,
                           command=[sys.executable, "-c", "pass"])


def test_second_serve_on_the_same_data_dir_fails_fast_with_a_clear_message(tmp_path):
    data = tmp_path / "data"
    data.mkdir()
    with FileLock(data / "server.lock", timeout=0):
        started = time.monotonic()
        result = subprocess.run(
            [sys.executable, "-m", "symbiknow.brain.cli", "serve", "--data-dir", str(data),
             "--port", str(free_port()), "--admin-token-file", str(tmp_path / "token")],
            capture_output=True, text=True, timeout=60,
            env={**os.environ, "PYTHONPATH": str(Path(cli.__file__).resolve().parents[2])},
        )
    assert result.returncode == 2
    assert "already owns" in result.stderr and "server.lock" in result.stderr
    assert time.monotonic() - started < 30
    assert (tmp_path / "token").exists()


def test_prepare_environment_sets_brain_variables(tmp_path, monkeypatch):
    for name in ("SYMBIKNOW_BRAIN", "SYMBIKNOW_DATA_DIR", "SYMBIKNOW_BRAIN_ADMIN_TOKEN_FILE", "SYMBIKNOW_SENSES_DIR",
                 "HF_HOME", "HF_HUB_DISABLE_TELEMETRY", "DO_NOT_TRACK", "SYMBIKNOW_STORAGE_ONLY", "SYMBIKNOW_WARMUP"):
        monkeypatch.setenv(name, "x")
    cli.prepare_environment(tmp_path, tmp_path / "token")
    assert os.environ["SYMBIKNOW_BRAIN"] == "1"
    assert os.environ["SYMBIKNOW_DATA_DIR"] == str(tmp_path)
    assert os.environ["SYMBIKNOW_SENSES_DIR"] == str(tmp_path / "models" / "senses")
    assert os.environ["HF_HOME"] == str(tmp_path / "models")
