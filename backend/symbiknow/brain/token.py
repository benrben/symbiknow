"""The admin token file: created once with a strong random token, readable only by its owner."""

from __future__ import annotations

import os
import secrets
from pathlib import Path


def ensure_token_file(path: Path) -> str:
    """Return the token in path, creating the file (mode 0600) with a new random token when it is missing."""
    path = Path(path).expanduser().resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        token = path.read_text(encoding="utf-8").strip()
        if not token:
            raise ValueError(f"The admin token file {path} is empty; delete it to get a new token")
        return token
    token = secrets.token_urlsafe(32)
    with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
        handle.write(token + "\n")
    return token
