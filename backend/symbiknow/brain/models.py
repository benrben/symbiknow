"""Fetch the three senses models (eyes, pointer, change) into <data-dir>/models/senses on first start.

The wheel carries only models_manifest.json (sha256 per file, identical to models/senses/manifest.json in the repo)
and models_sizes.json (byte sizes, for progress). Every file is fetched from a source, written to <file>.part,
verified against the manifest and renamed into place, so a half-written or tampered file is never used. An
interrupted download resumes from the .part file.

Source (env SYMBIKNOW_BRAIN_MODELS_SOURCE): an https base URL or a local folder laid out like models/senses
(<source>/eyes/model.safetensors ...). Default: the public repository, pinned to a commit whose files match the
manifest; github.com/<repo>/raw/<commit>/<path> serves Git LFS files and plain files alike.
"""

from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from pathlib import Path
from typing import Callable

PIN_COMMIT = "ceee16bc2c05a53d0a6fff9cb03ec8104e453350"
DEFAULT_SOURCE = f"https://github.com/benrben/symbiknow/raw/{PIN_COMMIT}/models/senses"
ENV_SOURCE = "SYMBIKNOW_BRAIN_MODELS_SOURCE"
CHUNK = 1024 * 1024
HERE = Path(__file__).resolve().parent


class ModelFetchError(RuntimeError):
    pass


class PermanentFetchError(ModelFetchError):
    """A missing file or a refused request: retrying cannot help."""


def manifest() -> dict[str, dict[str, str]]:
    return json.loads((HERE / "models_manifest.json").read_text())


def sizes() -> dict[str, int]:
    return json.loads((HERE / "models_sizes.json").read_text())


def wanted() -> list[tuple[str, str, int]]:
    """(relative path, sha256, size) for every model file, small files first."""
    known = sizes()
    items = [(f"{name}/{path}", digest, known[f"{name}/{path}"])
             for name, files in manifest().items() for path, digest in files.items()]
    return sorted(items, key=lambda item: (item[2], item[0]))


def total_bytes() -> int:
    return sum(size for _, _, size in wanted())


def sha256_of(path: Path) -> str:
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def is_complete(root: Path) -> bool:
    """True when every file exists with the right size and hash (the same test the senses run before loading)."""
    if not (root / "manifest.json").is_file():
        return False
    for relative, digest, size in wanted():
        path = root / relative
        try:
            if path.stat().st_size != size or sha256_of(path) != digest:
                return False
        except OSError:
            return False
    return True


class Progress:
    """Thread-safe counters read by /health while the download runs."""

    def __init__(self):
        self.lock = threading.Lock()
        self.done_bytes = 0
        self.total_bytes = total_bytes()
        self.file = ""
        self.files_done = 0
        self.files_total = len(wanted())

    def add(self, count: int):
        with self.lock:
            self.done_bytes += count

    def snapshot(self) -> dict:
        with self.lock:
            return {"done_bytes": self.done_bytes, "total_bytes": self.total_bytes, "file": self.file,
                    "files_done": self.files_done, "files_total": self.files_total}


def _source() -> str:
    return os.environ.get(ENV_SOURCE) or DEFAULT_SOURCE


def _fetch_local(source: Path, relative: str, part: Path, progress: Progress):
    origin = source / relative
    if not origin.is_file():
        raise PermanentFetchError(f"{origin} is missing")
    offset = part.stat().st_size if part.exists() else 0
    with origin.open("rb") as src, part.open("ab") as out:
        if offset:
            src.seek(offset)
            progress.add(offset)
        while block := src.read(CHUNK):
            out.write(block)
            progress.add(len(block))
        out.flush()
        os.fsync(out.fileno())


def _fetch_http(base: str, relative: str, part: Path, progress: Progress, size: int):
    import httpx

    url = base.rstrip("/") + "/" + relative
    offset = part.stat().st_size if part.exists() else 0
    if offset >= size:  # complete (or oversized) leftovers: start over, the hash decides
        part.unlink()
        offset = 0
    headers = {"Range": f"bytes={offset}-"} if offset else {}
    timeout = httpx.Timeout(30.0, read=60.0)
    with httpx.stream("GET", url, headers=headers, follow_redirects=True, timeout=timeout) as response:
        if response.status_code == 200 and offset:
            offset = 0  # the server ignored the range: start from the beginning
            part.unlink()
        elif response.status_code not in (200, 206):
            message = f"{url} answered HTTP {response.status_code}"
            if 400 <= response.status_code < 500 and response.status_code not in (408, 416, 429):
                raise PermanentFetchError(message)
            if response.status_code == 416:
                part.unlink(missing_ok=True)  # the partial file is longer than the real one
            raise ModelFetchError(message)
        progress.add(offset)
        with part.open("ab") as out:
            for block in response.iter_bytes():  # as they arrive: a cut keeps what came
                out.write(block)
                progress.add(len(block))
            out.flush()
            os.fsync(out.fileno())


def _fetch_one(root: Path, relative: str, digest: str, size: int, source: str, progress: Progress,
               attempts: int, wait: Callable[[float], None]):
    final = root / relative
    final.parent.mkdir(parents=True, exist_ok=True)
    part = final.with_name(final.name + ".part")
    failure = "unknown failure"
    for attempt in range(attempts):
        before = progress.snapshot()["done_bytes"]
        try:
            if source.startswith(("http://", "https://")):
                _fetch_http(source, relative, part, progress, size)
            else:
                _fetch_local(Path(source).expanduser(), relative, part, progress)
            if part.stat().st_size == size and sha256_of(part) == digest:
                os.replace(part, final)
                return
            failure = f"{relative} does not match the manifest (size or sha256)"
            part.unlink(missing_ok=True)  # corrupt or tampered: never resume from it
        except PermanentFetchError as exc:
            failure = str(exc)
            break
        except ModelFetchError as exc:
            failure = str(exc)
        except Exception as exc:  # network errors keep the .part file: the next attempt resumes
            failure = f"{relative}: {type(exc).__name__}: {exc}"
        with progress.lock:  # forget this attempt's bytes; the next one counts them again
            progress.done_bytes = before
        if attempt + 1 < attempts:
            wait(min(30.0, 2.0 ** attempt))
    raise ModelFetchError(f"could not fetch {relative}: {failure}")


def _copy_onnx_sidecar(root: Path, source: str | None = None) -> None:
    """If the local models source has onnx/*.onnx (Rust worker), copy them beside the safetensors.

    Not in the torch manifest (and not downloaded from GitHub): optional lean-path artifacts.
    """
    import shutil

    source = source or _source()
    if source.startswith(("http://", "https://")):
        return
    src = Path(source).expanduser().resolve() / "onnx"
    if not src.is_dir():
        return
    dest = root / "onnx"
    dest.mkdir(parents=True, exist_ok=True)
    for path in src.glob("*.onnx"):
        target = dest / path.name
        try:
            if target.is_file() and target.stat().st_size == path.stat().st_size:
                continue
        except OSError:
            pass
        shutil.copy2(path, target)


def ensure_models(root: Path, source: str | None = None, progress: Progress | None = None,
                  attempts: int = 5, wait: Callable[[float], None] = time.sleep) -> Progress:
    """Make root hold every verified model file; fetch only what is missing or wrong. Raises ModelFetchError."""
    progress = progress or Progress()
    source = source or _source()
    root.mkdir(parents=True, exist_ok=True)
    (root / "manifest.json").write_bytes((HERE / "models_manifest.json").read_bytes())
    for relative, digest, size in wanted():
        progress.file = relative
        path = root / relative
        try:
            if path.stat().st_size == size and sha256_of(path) == digest:
                progress.add(size)
                progress.files_done += 1
                continue
        except OSError:
            pass
        path.unlink(missing_ok=True)
        _fetch_one(root, relative, digest, size, source, progress, attempts, wait)
        progress.files_done += 1
    progress.file = ""
    _copy_onnx_sidecar(root, source)
    return progress
