"""Start and stop a brain server from Python.

    from symbiknow.brain import launcher
    brain = launcher.start(data_dir, port=8790, admin_token_file=token_path, timeout=900)
    brain.mcp_url, brain.admin_token, brain.health()
    brain.stop()

start() spawns `python -m symbiknow.brain.cli serve ...` as a subprocess and waits until GET /health says
"ready" (first start downloads about 750 MB of models, so give it minutes). If the server exits, reports an
error or the time runs out, start() raises BrainStartError with the reason and the end of the server's log.
stop() only ever signals the process this module started.
"""

from __future__ import annotations

import atexit
import json
import os
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

from symbiknow.brain.config import DEFAULT_PORT
from symbiknow.brain.token import ensure_token_file


class BrainStartError(RuntimeError):
    pass


def _log_tail(path: Path, lines: int = 25) -> str:
    try:
        return "\n".join(path.read_text(errors="replace").splitlines()[-lines:])
    except OSError:
        return "(no log)"


@dataclass
class BrainHandle:
    data_dir: Path
    port: int
    admin_token: str
    admin_token_file: Path
    process: subprocess.Popen
    log_path: Path
    url: str = field(init=False)
    mcp_url: str = field(init=False)

    def __post_init__(self):
        self.url = f"http://127.0.0.1:{self.port}"
        self.mcp_url = self.url + "/mcp"

    @property
    def pid(self) -> int:
        return self.process.pid

    def running(self) -> bool:
        return self.process.poll() is None

    def health(self, timeout: float = 2.0) -> dict | None:
        """The /health body, or None when the server does not answer."""
        try:
            with urllib.request.urlopen(self.url + "/health", timeout=timeout) as response:
                return json.loads(response.read())
        except (OSError, ValueError, urllib.error.URLError):
            return None

    def wait_ready(self, timeout: float = 600.0, poll: float = 0.25, on_progress=None) -> dict:
        deadline = time.monotonic() + timeout
        while True:
            if not self.running():
                raise BrainStartError(f"the brain server exited with code {self.process.returncode}:\n"
                                      + _log_tail(self.log_path))
            body = self.health()
            if body is not None:
                if on_progress:
                    on_progress(body)
                if body.get("status") == "ready":
                    return body
                if body.get("status") == "error":
                    message = body.get("error", "unknown error")
                    self.stop()
                    raise BrainStartError(f"the brain server reported an error: {message}\n" + _log_tail(self.log_path))
            if time.monotonic() >= deadline:
                last = body
                self.stop()
                raise BrainStartError(f"the brain was not ready after {timeout:.0f} s (last health: {last}):\n"
                                      + _log_tail(self.log_path))
            time.sleep(poll)

    def stop(self, timeout: float = 20.0) -> None:
        """SIGTERM (a clean shutdown), then SIGKILL of the server's own process group if it does not finish."""
        process = self.process
        if process.poll() is not None:
            return
        process.terminate()
        try:
            process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(process.pid, signal.SIGKILL)  # its own session: only the server and its helpers
            except ProcessLookupError:
                pass
            process.kill()
            process.wait()


def start(data_dir, port: int = DEFAULT_PORT, admin_token_file=None, timeout: float | None = 600.0,
          env: dict | None = None, on_progress=None, command: list[str] | None = None) -> BrainHandle:
    """Start the server and wait for "ready" (timeout=None returns right after launch; call wait_ready later).

    `command` replaces the server command line (for tests); `env` adds environment variables, for example
    SYMBIKNOW_BRAIN_MODELS_SOURCE for an offline install."""
    data_dir = Path(data_dir).expanduser().resolve()
    data_dir.mkdir(parents=True, exist_ok=True)
    token_file = Path(admin_token_file or data_dir / "admin-token").expanduser().resolve()
    token = ensure_token_file(token_file)
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", port)) == 0:
            raise BrainStartError(f"port {port} on 127.0.0.1 is already in use")
    log_path = data_dir / "brain.log"
    with log_path.open("ab") as log:
        process = subprocess.Popen(
            command or [sys.executable, "-m", "symbiknow.brain.cli", "serve", "--data-dir", str(data_dir),
                        "--port", str(port), "--admin-token-file", str(token_file)],
            stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT, start_new_session=True,
            env={**os.environ, **(env or {})},
        )
    handle = BrainHandle(data_dir, port, token, token_file, process, log_path)
    atexit.register(handle.stop)
    if timeout is not None:
        handle.wait_ready(timeout, on_progress=on_progress)
    return handle
