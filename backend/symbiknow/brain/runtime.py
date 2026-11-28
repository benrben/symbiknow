"""Brain-mode state shared by the model download, the warm-up and GET /health (all in the server process)."""

from __future__ import annotations

import logging
import os
import threading
from pathlib import Path

from symbiknow.brain import models

log = logging.getLogger("symbiknow.brain")


class BrainState:
    def __init__(self):
        self.lock = threading.Lock()
        self.models_ready = threading.Event()
        self.reset()

    def reset(self):
        with self.lock:
            self.models_ready.clear()
            self.warmed = False
            self.error: str | None = None
            self.progress: models.Progress | None = None
            self.thread: threading.Thread | None = None

    def health(self) -> dict:
        with self.lock:
            body = {"version": package_version()}
            if self.error:
                body.update(status="error", error=self.error)
            elif self.warmed:
                body["status"] = "ready"
            else:
                body["status"] = "loading_models"
                body["phase"] = "warming_up" if self.models_ready.is_set() else "downloading_models"
            if self.progress is not None and not self.warmed:
                body["progress"] = self.progress.snapshot()
            return body

    def fail(self, message: str):
        with self.lock:
            self.error = message
        log.error("Brain error: %s", message)


STATE = BrainState()


def package_version() -> str:
    try:
        from importlib.metadata import version

        return version("symbiknow")
    except Exception:
        return "unknown"


def senses_dir(data_dir: Path) -> Path:
    return Path(os.environ.get("SYMBIKNOW_SENSES_DIR") or Path(data_dir) / "models" / "senses")


def start_model_fetch(data_dir: Path) -> None:
    """Begin (once per process) fetching the models in the background; /health reports the progress."""
    with STATE.lock:
        if STATE.thread is not None:
            return
        root = senses_dir(data_dir)
        os.environ.setdefault("SYMBIKNOW_SENSES_DIR", str(root))
        STATE.progress = models.Progress()
        STATE.thread = threading.Thread(target=_fetch, args=(root, STATE.progress), name="brain-models", daemon=True)
    root.mkdir(parents=True, exist_ok=True)
    # The senses compare their files with this manifest, so it must exist before anything asks for a model.
    (root / "manifest.json").write_bytes((models.HERE / "models_manifest.json").read_bytes())
    STATE.thread.start()


def _fetch(root: Path, progress: models.Progress):
    try:
        models.ensure_models(root, progress=progress)
        # A search that came in during the download may have cached "model missing"; forget it.
        from symbiknow.senses import runtime as senses_runtime

        senses_runtime._check.cache_clear()
        STATE.models_ready.set()
    except Exception as exc:
        STATE.fail(f"Model download failed: {exc}")


def wait_for_models(stop: threading.Event) -> bool:
    """Block until the models are in place. False when the server is stopping or the download failed."""
    while not stop.is_set():
        if STATE.models_ready.wait(0.5):
            return True
        if STATE.error:
            return False
    return False


def warm_finished(error: str | None = None) -> None:
    if error:
        STATE.fail(error)
    else:
        with STATE.lock:
            STATE.warmed = True
        log.info("Brain ready")
