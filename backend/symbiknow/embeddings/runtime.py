"""Text search vectors from Symbiknow's own Eyes sense, owned by one serialized, idle-aware manager.

Eyes (models/senses/eyes, 150M, 768 dimensions) replaced EmbeddingGemma: on Ben's 152 test questions over the
real 512-token chunks, Eyes top 40 + Pointer put the right passage first 84.2% of the time vs 82.2% for Gemma +
Pointer, and it lost no question Gemma had. Symbiknow indexes text only: an image is searchable through the
description saved with it, never through its pixels.

The model id carries the Eyes weights' digest, so stored vectors from another model (EmbeddingGemma or an older
Eyes pack) never mix with new ones: search filters on it, and search.index.stale_documents() lists what to
re-index.
"""

from __future__ import annotations

import json
import os
import threading
import time
from functools import lru_cache
from pathlib import Path

import numpy as np

from symbiknow.embeddings.scheduling import ModelTurns
from symbiknow.core.cache import ByteLRU, CoalescingCache, dependency_key, reuse_success
from symbiknow.search.metrics import add

DIMENSION = 768
CHUNK_TOKENS = 512  # chunk size in Eyes tokens; Eyes reads up to 640 with the "title: ... | text:" prefix
_RUNTIME_LOCK = threading.RLock()


class EmbeddingUnavailable(RuntimeError):
    pass


def _eyes_folder():
    from symbiknow.senses.runtime import root

    return root() / "eyes"


@lru_cache(maxsize=4)
def _weights_digest(folder):
    try:
        return json.loads((Path(folder).parent / "manifest.json").read_text())["eyes"]["model.safetensors"]
    except (OSError, ValueError, KeyError):
        return "unknown"


def model_id():
    return "symbiknow-eyes-" + _weights_digest(str(_eyes_folder()))[:16]


def runtime_name():
    return "eyes"


def descriptor():
    return {
        "model": model_id(),
        "dimensions": DIMENSION,
        "query_prefix": "title: none | text: ",
        "document_prefix": "title: {title} | text: {text}",
        "pooling": "cls",
        "normalize": True,
        "max_tokens": 640,
    }


def validate_index(data_dir):
    """Record which model makes the stored vectors. A different earlier model is not an error: its vectors are
    ignored by search (filtered by model id) and stale_documents() lists the documents to re-index.
    Returns True when the index manifest changed."""
    from symbiknow.organization.edits import atomic
    from symbiknow.search.index import INDEX_LOCK

    with INDEX_LOCK:
        path = Path(data_dir) / "index" / "embedding-runtime.json"
        requested = descriptor()
        if path.exists() and json.loads(path.read_text()) == requested:
            return False
        path.parent.mkdir(parents=True, exist_ok=True)
        atomic(path, requested)
        path.with_name("embedding-runtime-compatibility.json").unlink(missing_ok=True)  # Gemma precision receipts
        return True


def get_tokenizer():
    with _RUNTIME_LOCK:
        return _tokenizer(str(_eyes_folder()))


@lru_cache(maxsize=2)
def _tokenizer(folder):
    from symbiknow import senses
    from transformers import PreTrainedTokenizerFast

    if not senses.available("eyes"):  # also checks tokenizer.json against the manifest
        raise EmbeddingUnavailable("Eyes text search model unavailable: " + str(senses.stats()["eyes"]["reason"]))
    # The plain tokenizer file: AutoTokenizer would read Eyes' custom model config and ask to run its code.
    # It only counts tokens (chunking, size warnings), so no length limit; Eyes truncates its own input at 640.
    return PreTrainedTokenizerFast(tokenizer_file=str(Path(folder) / "tokenizer.json"), model_max_length=10**9)


class EyesRuntime:
    """A lease on the Eyes model loaded by symbiknow.senses (which checks its files against the manifest)."""

    def __init__(self):
        from symbiknow import senses

        if not senses.available("eyes"):
            raise EmbeddingUnavailable("Eyes text search model unavailable: " + str(senses.stats()["eyes"]["reason"]))

    def encode(self, items):
        from symbiknow.senses.runtime import encode_eyes

        return encode_eyes(items)

    def clear(self):
        from symbiknow.senses.runtime import release_gpu_cache, uses_child_worker

        # A child worker (process or rust) keeps the models in the child. Importing it here would pin hundreds of MB in the parent
        # on every job_boundary, which undoes Linux idle reclaim.
        if uses_child_worker():
            return
        import torch

        release_gpu_cache()  # on the GPU thread: MPS calls from other threads crashed the server
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    def release(self):
        """Also drop the Eyes model itself from memory (clear() only returns cached GPU buffers)."""
        from symbiknow.senses.runtime import unload

        unload(("eyes",))


class ModelManager:
    """Serializes embedding work (interactive queries first) and caches recent vectors."""

    def __init__(self, factory=None, timeout=None):
        self.lock = threading.RLock()
        self.turns = ModelTurns()
        self.cache_lock = threading.RLock()
        self.query_vectors = ByteLRU(max_entries=128, max_bytes=1024**2)
        self.document_vectors = ByteLRU(max_entries=64, max_bytes=8 * 1024**2)
        self.query_flights = CoalescingCache(max_entries=0, max_bytes=0, max_inflight=32)
        self.document_flights = CoalescingCache(max_entries=0, max_bytes=0, max_inflight=32)
        self.cache_epoch = 0
        self._runtime_identity = None
        self.runtime = None
        self.timer = None
        self.last_used = 0.0
        self.loads = 0
        self.factory = factory
        self.timeout = (
            float(os.getenv("SYMBIKNOW_MODEL_IDLE_SECONDS", "0")) if timeout is None else timeout
        )

    @property
    def model_id(self):
        return model_id()

    @property
    def tokenizer(self):
        return get_tokenizer()

    @property
    def chunk_tokenizer(self):
        return _chunk_tokenizer()

    def _unload(self):
        if self.runtime is not None:
            self.runtime.clear()
            release = getattr(self.runtime, "release", None)
            if release is not None:
                release()  # the model the senses module holds for Eyes, which clear() leaves loaded
            self.runtime = None
            self._runtime_identity = None

    def unload(self, force=False):
        with self.turns.turn(), self.lock:
            if force or time.monotonic() - self.last_used >= self.timeout:
                self._unload()
                if force:
                    self._clear_vectors()
                if self.timer:
                    self.timer.cancel()
                    self.timer = None

    def _configuration(self):
        return dict(descriptor(), factory=id(self.factory) if self.factory is not None else "configured-runtime")

    def _clear_vectors(self):
        with self.cache_lock:
            self.cache_epoch += 1
            self.query_vectors.clear()
            self.document_vectors.clear()

    def _encode(self, items, *, interactive=False):
        from symbiknow.embeddings.scheduling import BACKGROUND_WORK

        with self.turns.turn(interactive=interactive and not BACKGROUND_WORK.get()), self.lock:
            if self.timer:
                self.timer.cancel()
                self.timer = None
            try:
                configuration = self._configuration()
                if self._runtime_identity and self._runtime_identity != configuration:
                    self._unload()
                if self.runtime is None:
                    self.runtime = (self.factory or EyesRuntime)()
                    self._runtime_identity = configuration
                    self.loads += 1
                vectors = np.asarray(self.runtime.encode(items), dtype=np.float32)
                if vectors.ndim != 2 or vectors.shape[1] < 1 or len(vectors) != len(items):
                    raise EmbeddingUnavailable("Eyes returned a different vector count than its inputs")
                if not np.isfinite(vectors).all():
                    raise EmbeddingUnavailable("Eyes returned nonfinite vectors")
                return vectors
            except EmbeddingUnavailable:
                raise
            except Exception as exc:
                raise EmbeddingUnavailable(f"Eyes text search model failed: {exc}") from exc
            finally:
                self.last_used = time.monotonic()
                if self.timeout > 0:
                    self.timer = threading.Timer(self.timeout, self.unload)
                    self.timer.daemon = True
                    self.timer.start()

    def _cached_text(self, items, *, interactive=False):
        # No document/evidence/library identity enters these normalized vectors.
        # Inputs already include the exact title/query preprocessing prefix.
        inputs = tuple(items)
        cache = self.query_vectors if interactive else self.document_vectors
        flights = self.query_flights if interactive else self.document_flights
        namespace = "query-vectors" if interactive else "document-vectors"
        with self.cache_lock:
            epoch = self.cache_epoch
        key = dependency_key(namespace, inputs=inputs, runtime=self._configuration(), epoch=epoch)

        def compute():
            # Own the array's bytes; views into Torch allocations must not bypass accounting.
            return dict(key=key, vectors=np.array(self._encode(list(inputs), interactive=interactive), copy=True))

        payload, hit = reuse_success(
            cache, key, compute, lock=self.cache_lock, flights=flights,
            successful=lambda value: self.cache_epoch == epoch,
            publication_key=lambda value: value["key"],
        )
        add("embedding_cache_hits" if hit else "embedding_cache_misses", 1)
        return np.array(payload["vectors"], copy=True)

    def embed_documents(self, texts, title="none"):
        return self._cached_text([f"title: {title or 'none'} | text: {text}" for text in texts])

    def embed_query(self, query):
        return self._cached_text([f"title: none | text: {query}"], interactive=True)[0]

    def job_boundary(self):
        with self.lock:
            if self.runtime:
                self.runtime.clear()

    def conversion_boundary(self):
        # Memory-constrained installs can opt into releasing caches at conversion/job boundaries.
        if self.timeout > 0 or os.environ.get("SYMBIKNOW_RELEASE_MODELS_AFTER_JOB") == "1":
            self.unload(force=True)

    def _vector_cache_stats(self):
        with self.cache_lock:
            return dict(query=self.query_vectors.stats(), documents=self.document_vectors.stats(),
                        query_inflight=self.query_flights.stats(),
                        documents_inflight=self.document_flights.stats(), epoch=self.cache_epoch)

    def stats(self):
        import sys

        with self.lock:
            result = {
                "model": model_id(),
                "loaded": self.runtime is not None,
                "loads": self.loads,
                "queue": self.turns.stats(),
                "vector_caches": self._vector_cache_stats(),
                "idle_seconds": self.timeout,
            }
            torch = sys.modules.get("torch")
            if torch is not None:
                if torch.backends.mps.is_available():
                    from symbiknow.senses.runtime import on_gpu

                    result["mps"] = on_gpu(lambda: {  # every MPS call runs on the one GPU thread
                        "active_bytes": torch.mps.current_allocated_memory(),
                        "driver_bytes": torch.mps.driver_allocated_memory(),
                    })
                if torch.cuda.is_initialized():
                    result["cuda"] = {
                        "active_bytes": torch.cuda.memory_allocated(),
                        "reserved_bytes": torch.cuda.memory_reserved(),
                    }
            return result


@lru_cache(maxsize=1)
def _chunk_tokenizer():
    from docling_core.transforms.chunker.tokenizer.base import BaseTokenizer

    class ChunkTokenizer(BaseTokenizer):
        def count_tokens(self, text):
            with _RUNTIME_LOCK:
                return len(get_tokenizer().encode(text, add_special_tokens=False))

        def get_max_tokens(self):
            return CHUNK_TOKENS

        def get_tokenizer(self):
            return get_tokenizer()

    return ChunkTokenizer()


_MANAGER = ModelManager()


def get_embedder():
    return _MANAGER


def unload_idle(force=False):
    _MANAGER.unload(force=force)
