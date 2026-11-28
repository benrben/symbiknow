"""Find the native helper programs: prebuilt copies shipped inside the package first, then the old places.

Order: the named environment variable, the package (symbiknow/_native/<platform>/), the source checkout's
.tools/native/bin (only in a checkout, never the working directory of an installed package), then PATH.
"""

from __future__ import annotations

import os
import platform
import shutil
import stat
import tempfile
from pathlib import Path

from symbiknow.core.paths import REPO_ROOT, SOURCE_CHECKOUT

PACKAGED = Path(__file__).resolve().parents[1] / "_native"


def platform_tag(system: str | None = None, machine: str | None = None) -> str | None:
    """darwin-arm64, linux-x86_64 or linux-aarch64; None where no binaries are shipped."""
    system = (system or platform.system()).lower()
    machine = (machine or platform.machine()).lower()
    machine = {"amd64": "x86_64", "arm64": "arm64" if system == "darwin" else "aarch64"}.get(machine, machine)
    tag = f"{system}-{machine}"
    return tag if tag in {"darwin-arm64", "linux-x86_64", "linux-aarch64"} else None


def packaged(name: str, root: Path = PACKAGED, tag: str | None = None) -> Path | None:
    tag = tag or platform_tag()
    path = root / tag / name if tag else None
    return _runnable(path) if path is not None and path.is_file() else None


def _runnable(path: Path) -> Path | None:
    """The file itself when it can be executed; else fixed in place, else an executable copy in a temp folder
    (a read-only site-packages, or an installer that dropped the execute bit)."""
    if os.access(path, os.X_OK):
        return path
    try:
        path.chmod(path.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
        if os.access(path, os.X_OK):
            return path
    except OSError:
        pass
    copy_dir = Path(tempfile.gettempdir()) / f"symbiknow-native-{os.getuid()}" / path.parent.name
    copy = copy_dir / path.name
    try:
        copy_dir.mkdir(parents=True, exist_ok=True)
        if not copy.exists() or copy.stat().st_size != path.stat().st_size:
            staged = copy.with_suffix(f".{os.getpid()}")
            shutil.copyfile(path, staged)
            staged.chmod(0o755)
            os.replace(staged, copy)
        return copy if os.access(copy, os.X_OK) else None
    except OSError:
        return None


def find(name: str, env_var: str | None = None) -> str | None:
    if env_var and os.environ.get(env_var):
        return os.environ[env_var]
    found = packaged(name)
    if found is not None:
        return str(found)
    if SOURCE_CHECKOUT:
        local = REPO_ROOT / ".tools/native/bin" / name
        if local.exists():
            return str(local)
    return shutil.which(name)
