"""Brain mode settings. `symbiknow-brain serve` sets these environment variables before the server starts.

Ben's own app never sets SYMBIKNOW_BRAIN, so every brain-mode branch stays off there.
"""

from __future__ import annotations

import os
from pathlib import Path

DEFAULT_PORT = 8790
ENV_BRAIN = "SYMBIKNOW_BRAIN"
ENV_ADMIN_TOKEN_FILE = "SYMBIKNOW_BRAIN_ADMIN_TOKEN_FILE"


def brain_mode() -> bool:
    return os.environ.get(ENV_BRAIN) == "1"


def admin_token_file() -> Path | None:
    value = os.environ.get(ENV_ADMIN_TOKEN_FILE)
    return Path(value).expanduser().resolve() if value else None


def admin_token() -> str | None:
    """The admin token, read fresh so a rotated file takes effect without a restart."""
    path = admin_token_file()
    if path is None:
        return None
    try:
        token = path.read_text(encoding="utf-8").strip()
    except OSError:
        return None
    return token or None
