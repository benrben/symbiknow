"""symbiknow-brain: run Symbiknow as a headless shared-memory server for other programs.

    symbiknow-brain serve --data-dir DIR [--port 8790] [--admin-token-file FILE]
    symbiknow-brain fetch-models --data-dir DIR

Nothing from symbiknow.api is imported here: the server modules read their settings from the environment when
they are imported, so this module sets the environment first and hands uvicorn an import string.
"""

from __future__ import annotations

import argparse
import os
import socket
import sys
from pathlib import Path

from symbiknow.brain import config
from symbiknow.brain.token import ensure_token_file


def _fail(message: str, code: int = 2):
    print(f"symbiknow-brain: {message}", file=sys.stderr)
    raise SystemExit(code)


def _check_owner(data_dir: Path):
    from filelock import FileLock, Timeout

    lock = FileLock(data_dir / "server.lock", timeout=0)
    try:
        lock.acquire()
    except Timeout:
        _fail(f"another Symbiknow server already owns {data_dir} (it holds server.lock); stop it first, "
              "or use a different --data-dir")
    lock.release()


def _check_port(port: int):
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", port)) == 0:
            _fail(f"port {port} on 127.0.0.1 is already in use; choose another --port")


def prepare_environment(data_dir: Path, token_file: Path) -> None:
    os.environ.update({
        config.ENV_BRAIN: "1",
        "SYMBIKNOW_DATA_DIR": str(data_dir),
        config.ENV_ADMIN_TOKEN_FILE: str(token_file),
        "SYMBIKNOW_SENSES_DIR": str(data_dir / "models" / "senses"),
        "HF_HOME": str(data_dir / "models"),
        "HF_HUB_DISABLE_TELEMETRY": "1",
        "DO_NOT_TRACK": "1",
        "SYMBIKNOW_STORAGE_ONLY": "0",
        "SYMBIKNOW_WARMUP": "1",
    })


def serve(args) -> None:
    data_dir = Path(args.data_dir).expanduser().resolve()
    data_dir.mkdir(parents=True, exist_ok=True)
    token_file = Path(args.admin_token_file or data_dir / "admin-token").expanduser().resolve()
    ensure_token_file(token_file)
    _check_owner(data_dir)
    _check_port(args.port)
    prepare_environment(data_dir, token_file)
    import logging

    logging.basicConfig(level=logging.INFO)
    import uvicorn

    uvicorn.run("symbiknow.api.http:create_app", factory=True, host="127.0.0.1", port=args.port,
                timeout_graceful_shutdown=5)


def fetch_models(args) -> None:
    from symbiknow.brain import models

    root = Path(args.data_dir).expanduser().resolve() / "models" / "senses"
    progress = models.ensure_models(root)
    print(f"models ready in {root} ({progress.snapshot()['total_bytes']} bytes)")


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="symbiknow-brain", description=__doc__.split("\n")[0])
    commands = parser.add_subparsers(dest="command", required=True)
    run = commands.add_parser("serve", help="start the server on 127.0.0.1")
    run.add_argument("--data-dir", required=True, help="the brain's own data folder (one server per folder)")
    run.add_argument("--port", type=int, default=config.DEFAULT_PORT)
    run.add_argument("--admin-token-file", help="created with a random token when missing (default: DATA_DIR/admin-token)")
    run.set_defaults(handler=serve)
    fetch = commands.add_parser("fetch-models", help="download and verify the models, then exit")
    fetch.add_argument("--data-dir", required=True)
    fetch.set_defaults(handler=fetch_models)
    args = parser.parse_args(argv)
    args.handler(args)


if __name__ == "__main__":
    main()
