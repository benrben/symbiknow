"""Does symbiknow's idle unloading free the Eyes model? Uses the installed symbiknow (read-only) with our copy of the senses."""
import os, gc, sys
os.environ["SYMBIKNOW_SENSES_DIR"] = os.path.join(os.path.dirname(os.path.abspath(__file__)), "senses")
os.environ["SYMBIKNOW_SENSES_DEVICE"] = "cpu"
import psutil
rss = lambda: round(psutil.Process().memory_info().rss / 1e6)
from symbiknow.embeddings import runtime as er
from symbiknow.senses import runtime as sr
print("after import", rss())
m = er.get_embedder()
v = m._encode(["title: none | text: hello world"], interactive=True)
print("after first Eyes call", rss(), "loaded:", m.runtime is not None, "senses cache:", sr._model.cache_info())
er.unload_idle(force=True); gc.collect()
print("after unload_idle(force=True)", rss(), "loaded:", m.runtime is not None, "senses cache:", sr._model.cache_info())
sr._model.cache_clear(); gc.collect()
print("after _model.cache_clear()", rss(), "senses cache:", sr._model.cache_info())
