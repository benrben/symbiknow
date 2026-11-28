"""Ask is local recall: Pointer scores every retrieved passage and the best one answers if it reaches the cut-off."""

import asyncio
from copy import deepcopy

import pytest
from mcp import Client
from starlette.testclient import TestClient

from symbiknow.api import http as ui
from symbiknow.api import mcp as server
from symbiknow.cli.client import call
from symbiknow.search import index as search
from symbiknow.search import pointer

UI = {"Origin": "http://127.0.0.1", "X-Symbiknow-UI": "1"}
QUESTION = "hybrid mode keywords?"


def document(identity, *texts):
    return {
        "document_id": identity, "version": "v1", "filename": f"{identity}.md", "mime_type": "text/markdown",
        "retrieval": {"score": 1.0},
        "evidence": [{"evidence_id": f"{identity}:v1:t{n}", "text": text, "basis": "text",
                      "provenance": {"page": n + 1}} for n, text in enumerate(texts)],
    }


def complete(value):
    if "job_id" in value:
        assert value["status"] == "queued"
        server.application().jobs.process_one()
        value = server.application().jobs.get(value["job_id"])
        assert value["status"] == "completed", value
        return value["result"]
    return value


@pytest.fixture
def library(tmp_path, monkeypatch):
    """Retrieval and the final-head check are stubbed; Pointer itself is the fake from conftest (see local_pointer)."""
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    calls = []
    corpus = [
        document("d0", "Setup notes for the cluster.", "Hybrid mode combines keywords and semantic search."),
        document("d1", "A recipe for bread: flour, water and salt."),
        document("d2", "Mode switches are listed in the settings page."),
    ]

    def retrieve(root, query, mode, limit, folder, group, **kwargs):
        calls.append((mode, limit, folder, group))
        return deepcopy(corpus)[:limit]

    monkeypatch.setattr(search, "find_documents", retrieve)
    monkeypatch.setattr(
        server.application().search, "refresh",
        lambda rows, *a, **k: (deepcopy(rows), {"index": "fixture", "organization": "fixture"}),
    )
    return calls, TestClient(ui.create_app(), base_url="http://127.0.0.1")


def ask(question=QUESTION, **options):
    return complete(server.application().jobs.start("ask", dict(query=question, mode="hybrid", limit=10, evaluate=True,
                                                                folder=None, group=None, **options)))


def test_answered_when_the_best_passage_reaches_the_cutoff(library, local_pointer):
    result = ask()
    assert result["answer"] == {
        "status": "answered", "document_id": "d0", "version": "v1", "evidence_id": "d0:v1:t1", "score": 3.0,
        "reason": "Best passage scored 3.000, at or above the cut-off 3",
    }
    checks = {m["document_id"]: m["answer_check"] for m in result["matches"]}
    assert checks["d0"] == {"status": "answers", "score": 3.0, "evidence_id": "d0:v1:t1",
                            "answering": [{"evidence_id": "d0:v1:t1", "score": 3.0}]}
    # d2 holds one of the three question words: -1.0 is below the cut-off, so only related.
    assert checks["d2"] == {"status": "related", "score": -1.0, "evidence_id": "d2:v1:t0"}
    assert checks["d1"]["status"] == "related" and checks["d1"]["score"] == -3.0
    # Retrieval still returns every match, best first.
    assert [m["document_id"] for m in result["matches"]] == ["d0", "d2", "d1"]


def test_not_found_below_the_cutoff(library, local_pointer):
    result = ask("which port does the printer use?")
    assert result["answer"]["status"] == "not_found"
    assert result["answer"]["score"] < 0 and "document_id" not in result["answer"]
    assert "below the cut-off" in result["answer"]["reason"]
    assert result["matches"] and {m["answer_check"]["status"] for m in result["matches"]} == {"related"}


def test_cutoff_is_inclusive_and_env_overrides_it(library, local_pointer, monkeypatch):
    assert pointer.answer_logit() == pointer.ANSWER_LOGIT == 3.0
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", "3.0")  # exactly the best score: still an answer
    assert ask()["answer"]["status"] == "answered"
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", "3.5")
    stricter = ask()
    assert stricter["answer"]["status"] == "not_found" and stricter["answer"]["score"] == 3.0
    assert {m["answer_check"]["status"] for m in stricter["matches"]} == {"related"}
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", "-1.0")  # looser: d2's single hit now counts too
    looser = ask()
    assert {m["document_id"] for m in looser["matches"] if m["answer_check"]["status"] == "answers"} == {"d0", "d2"}
    monkeypatch.setattr(pointer, "ANSWER_LOGIT", 3.5)  # the module constant is the default
    monkeypatch.delenv("SYMBIKNOW_ANSWER_LOGIT")
    assert ask()["answer"]["status"] == "not_found"


@pytest.mark.parametrize("value", ["abc", "nan", "inf"])
def test_bad_cutoff_is_loud(monkeypatch, value):
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", value)
    with pytest.raises(ValueError, match="SYMBIKNOW_ANSWER_LOGIT"):
        pointer.answer_logit()


def test_unavailable_when_pointer_is_off_but_retrieval_still_returns(library):
    result = ask()  # tests run with every sense off
    assert result["answer"]["status"] == "unavailable"
    assert "Pointer is unavailable" in result["answer"]["reason"] and "turned off" in result["answer"]["reason"]
    assert [m["document_id"] for m in result["matches"]] == ["d0", "d1", "d2"]
    assert all("answer_check" not in m for m in result["matches"])


def test_unavailable_when_weights_are_missing(library, monkeypatch, tmp_path):
    from symbiknow.senses import runtime
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DIR", str(tmp_path))  # no manifest here
    runtime._check.cache_clear()
    try:
        result = ask()
    finally:
        runtime._check.cache_clear()
    assert result["answer"]["status"] == "unavailable" and "no manifest" in result["answer"]["reason"]
    assert result["matches"]


def test_plain_search_has_no_answer_and_keeps_the_requested_window(library, local_pointer):
    calls, _ = library
    browsed = server.search("hybrid", mode="hybrid", limit=3, detail="full")
    assert browsed["answer"] == {"status": "not_requested"}
    assert all("answer_check" not in m for m in browsed["matches"])
    answered = server.search("hybrid", mode="answer", limit=2, detail="full")
    assert len(answered["matches"]) == 2 and answered["answer"]["status"] in {"answered", "not_found"}
    assert [c[1] for c in calls] == [3, 2]


def test_keyword_search_with_evaluate_scores_but_keeps_retrieval_order(library, local_pointer):
    result = server.search(QUESTION, mode="keyword", limit=3, detail="full", evaluate=True)
    assert [m["document_id"] for m in result["matches"]] == ["d0", "d1", "d2"]  # not re-sorted
    assert result["answer"]["document_id"] == "d0"


def test_ask_over_mcp_and_http_is_one_answer(library, local_pointer):
    calls, http = library
    response = http.post("/api/ask", json={"query": QUESTION, "folder": "reflax"}, headers=UI)
    assert response.status_code == 200
    browser = complete(response.json())

    async def over_mcp():
        async with Client(server.mcp) as client:
            tool = next(t for t in (await client.list_tools()).tools if t.name == "ask")
            properties = tool.input_schema["properties"]
            assert set(properties) == {"query", "limit", "folder", "group", "detail", "continuation", "wait_seconds"}
            assert properties["limit"]["default"] == pointer.ASK_LIMIT == 10
            assert properties["limit"]["maximum"] == pointer.MAX_ASK_LIMIT == 100
            assert "hosted" not in tool.description.lower() and "Pointer" in tool.description
            return await call(client, "ask", {"query": QUESTION, "folder": "reflax", "detail": "full"})

    result = asyncio.run(over_mcp())
    assert calls == [("hybrid", 10, "reflax", None)] * 2
    assert browser["answer"] == result["answer"]
    assert result["answer"]["status"] == "answered" and result["answer"]["document_id"] == "d0"
    assert [m["answer_check"] for m in browser["matches"]] == [m["answer_check"] for m in result["matches"]]
    assert "evaluation" not in result and "related" not in result
    too_many = http.post("/api/ask", json={"query": "hello", "limit": 101}, headers=UI)
    assert too_many.status_code == 400 and "between 1 and 100" in too_many.json()["error"]


def test_ask_job_compact_page_names_the_answering_passage(library, local_pointer):
    async def exercise():
        async with Client(server.mcp) as client:
            started = (await client.call_tool("ask", {"query": QUESTION})).structured_content
            for _ in range(200):  # The server's own workers run the job.
                job = (await client.call_tool("get_job", {"job_id": started["job_id"]})).structured_content
                if job["status"] in {"completed", "failed"}:
                    break
                await asyncio.sleep(0.05)
            assert job["status"] == "completed", job
            return job["result"]

    page = asyncio.run(exercise())
    assert page["answer"]["status"] == "answered"
    top = page["matches"][0]
    assert top["answer_check"]["status"] == "answers"
    assert [e["evidence_id"] for e in top["evidence"]] == [page["answer"]["evidence_id"]]
    assert top["evidence"][0]["roles"] == ["answer"] and "Hybrid mode combines" in top["evidence"][0]["text"]


def test_ui_search_with_evaluate_is_an_ask_job(library, local_pointer):
    calls, http = library
    response = http.post("/api/search", json={"query": QUESTION, "mode": "hybrid", "evaluate": True, "limit": 5},
                         headers=UI)
    server.application().jobs.process_one()
    result = http.get("/api/job", params={"id": response.json()["job_id"]}).json()["result"]
    assert calls == [("hybrid", 5, None, None)]
    assert result["answer"]["status"] == "answered"
    assert result["matches"][0]["excerpt"] == "Hybrid mode combines keywords and semantic search."


def test_grep_entrypoint_does_not_score(library, local_pointer, monkeypatch):
    calls, http = library
    monkeypatch.setattr(pointer, "score_all", lambda *a: pytest.fail("Search must not score passages"))
    response = http.post("/api/search", json={"query": 'grep -in "hybrid"', "mode": "grep", "limit": 2}, headers=UI)
    assert response.status_code == 200
    complete(response.json())
    assert calls == [("grep", 2, None, None)]


def test_pending_job_result_and_withdrawn_answer(library, local_pointer):
    """A finished Ask whose passage later changes reports unavailable instead of a stale answer."""
    result = ask()
    changed = deepcopy(result)
    changed["matches"][0]["evidence"][1]["text"] = "Something else entirely."
    changed["matches"][0].pop("answer_check")
    assert pointer.confirm(result["matches"], result["answer"]) == result["answer"]
    withdrawn = pointer.confirm(changed["matches"], changed["answer"])
    assert withdrawn["status"] == "unavailable" and "changed" in withdrawn["reason"]


def _pointer_weights_present():
    from symbiknow.senses import runtime

    runtime._check.cache_clear()
    return runtime._check(str(runtime.root()), "pointer") is None


@pytest.mark.skipif(not _pointer_weights_present(), reason="shipped Pointer weights not present (git lfs pull)")
def test_real_pointer_answers_a_question_and_abstains_on_an_unrelated_one(tmp_path, monkeypatch):
    """The real cross-encoder on CPU, through the whole Ask path (retrieval stubbed to three fixed files)."""
    from symbiknow.senses import runtime

    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setenv("SYMBIKNOW_SENSES_DEVICE", "cpu")
    # Real logits sit near +7 to +9 for an answer and below +1 for an unrelated pairing; 0.0 is only a first guess,
    # so the cut-off is set between them here and calibrated separately.
    monkeypatch.setenv("SYMBIKNOW_ANSWER_LOGIT", "3.0")
    runtime._check.cache_clear()
    monkeypatch.setattr(server, "DATA_DIR", tmp_path)
    monkeypatch.setattr(server, "STORAGE_ONLY", False)
    corpus = [
        document("ports", "The backend listens on port 8765 and the UI on port 5173."),
        document("bread", "Bake the bread for forty minutes at 220 degrees."),
        document("notes", "Meeting notes from Tuesday about hiring plans."),
    ]
    monkeypatch.setattr(search, "find_documents", lambda *a, **k: deepcopy(corpus))
    monkeypatch.setattr(server.application().search, "refresh",
                        lambda rows, *a, **k: (deepcopy(rows), {"index": "fixture", "organization": "fixture"}))
    answered = ask("Which port does the backend listen on?")
    assert answered["answer"]["status"] == "answered" and answered["answer"]["document_id"] == "ports"
    assert answered["answer"]["score"] > 3.0
    assert answered["matches"][0]["answer_check"]["status"] == "answers"
    assert {m["answer_check"]["status"] for m in answered["matches"][1:]} == {"related"}
    missing = ask("What is the capital of Peru?")
    assert missing["answer"]["status"] == "not_found" and missing["answer"]["score"] < 3.0
    assert {m["answer_check"]["status"] for m in missing["matches"]} == {"related"}


def test_parts_split_only_separate_questions():
    assert pointer.parts("What embedding model does Symbiknow use, and what model do the levels run on?") == [
        "What embedding model does Symbiknow use?", "what model do the levels run on?"]
    assert pointer.parts("Where is the README kept? How long is the README now?") == [
        "Where is the README kept?", "How long is the README now?"]
    for single in ("How do the upload chunk size and the download range size compare?",
                   "Who drives the child chat, when the Chief delegates work?",
                   "Which file holds it and is it current?", "What is replacing Jev and why?"):
        assert pointer.parts(single) == [single]


def test_a_two_part_question_answers_each_part(library, local_pointer):
    calls, _ = library
    # As one question, every passage matches half its words (score 0, below the cut-off); each part matches fully.
    result = ask("How hybrid mode combines keywords, and how recipe bread flour water?")
    assert len(calls) == 2  # each part, not the whole question
    assert [(p["question"], p["status"], p["document_id"]) for p in result["answer"]["parts"]] == [
        ("How hybrid mode combines keywords?", "answered", "d0"), ("how recipe bread flour water?", "answered", "d1")]
    assert result["answer"]["status"] == "answered"
    assert "parts" not in ask()["answer"]


def test_a_list_passage_answers_through_its_best_line(library, local_pointer, monkeypatch):
    # The whole list matches the question's words only partly; one line matches them all.
    rules = ("Keep secrets out of Git.\nNever clear the temp folder as a whole.\n"
             "Run one backend per data directory.\nWarn before editing backend files.")
    corpus = [document("rules", rules)]
    monkeypatch.setattr(search, "find_documents", lambda *a, **k: deepcopy(corpus))
    from symbiknow import senses

    def diluted(query, passages):
        # Like the conftest fake, but a long text dilutes its match, as the real Pointer does.
        words = {w for w in query.lower().replace("?", " ").split() if len(w) > 3}
        return [6.0 * len({w for w in words if w in t.lower()}) / len(words) - len(t.split()) / 5 for _, t in passages]

    monkeypatch.setattr(senses, "pointer_scores", diluted)
    question = "clear temp folder whole?"
    assert pointer.lines_of(rules)[1] == "Never clear the temp folder as a whole."
    monkeypatch.setenv("SYMBIKNOW_POINTER_LINES", "0")
    assert ask(question)["answer"]["status"] == "not_found"
    monkeypatch.delenv("SYMBIKNOW_POINTER_LINES")
    answer = ask(question)["answer"]
    assert answer["status"] == "answered" and answer["line"] == "Never clear the temp folder as a whole."


def test_each_part_reads_only_the_passages_its_own_retrieval_found(library, local_pointer, monkeypatch):
    found = {"recipe": [document("d1", "A recipe for bread: flour, water and salt.")],
             "hybrid": [document("d0", "Hybrid mode combines keywords and semantic search.")]}
    monkeypatch.setattr(search, "find_documents",
                        lambda root, query, *a, **k: deepcopy(found["recipe" if "recipe" in query else "hybrid"]))
    from symbiknow import senses

    read, real = [], senses.pointer_scores
    monkeypatch.setattr(senses, "pointer_scores", lambda q, passages: read.append((q, [t for _, t in passages]))
                        or real(q, passages))
    result = ask("How hybrid mode combines keywords, and how recipe bread flour water?")
    assert read == [("How hybrid mode combines keywords?", ["Hybrid mode combines keywords and semantic search."]),
                    ("how recipe bread flour water?", ["A recipe for bread: flour, water and salt."])]
    assert [(p["status"], p["document_id"]) for p in result["answer"]["parts"]] == [("answered", "d0"),
                                                                                     ("answered", "d1")]
    assert {m["document_id"] for m in result["matches"]} == {"d0", "d1"}
