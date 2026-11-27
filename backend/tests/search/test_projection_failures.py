"""An empty answer result still observes the compact metadata budget."""

import copy
import json

import pytest

from symbiknow.search.projection import project_search

pytestmark = pytest.mark.usefixtures("small_pages")
COMPACT_BYTES = 32 * 1024


def unavailable_result(reason="Pointer is unavailable: turned off by settings"):
    return {"matches": [], "status": "ok", "answer": {"status": "unavailable", "reason": reason}}


def test_compact_keeps_the_exact_small_answer():
    result = unavailable_result()
    compact = project_search(result)
    assert compact["answer"] == result["answer"] and compact["matches"] == []
    assert len(json.dumps(compact, ensure_ascii=False, separators=(",", ":")).encode()) <= COMPACT_BYTES


def test_empty_result_rejects_oversized_compact_metadata():
    result = unavailable_result("😀" * 10000)
    saved = copy.deepcopy(result)
    with pytest.raises(ValueError, match="Compact metadata exceeds budget; repeat with detail=full"):
        project_search(result)
    assert project_search(result, "full") == saved and result == saved
