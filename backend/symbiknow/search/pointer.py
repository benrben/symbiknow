"""Pointer re-sort of retrieved evidence (sense "pointer", on by default; see symbiknow.senses).

SYMBIKNOW_POINTER_PER_FILE  plain search: score each file's first N retrieved passages (default SEARCH_PASSAGES_PER_FILE)
SYMBIKNOW_POINTER_CAP  plain search: then score only the first N of those in retrieval order, 0 = all (default)
SYMBIKNOW_ANSWER_LOGIT  Ask only: the lowest Pointer score that still counts as an answer (default ANSWER_LOGIT)
SYMBIKNOW_POINTER_LINES  Ask only: also score the single lines of the best N passages (default LINE_PASSAGES, 0 = off)

Pointer only reorders: it never adds or drops a document or passage. Each match's evidence is sorted by Pointer
score, then documents are sorted by their best passage. Measured on Ben's 152 test questions against the real
index (pointer_chunks.py in the senses training repo): right passage first 62.5% -> 82.2%, in the first six 77.6% -> 95.4%,
right document first 75.7% -> 88.8%; ~1.6 s per question for ~71 passages on Apple GPU (cap 24: 80.3% / 92.1%,
~0.7 s). When the sense is unavailable the retrieval order is kept and stats() says why.

Ask (search with evaluate=True) is local recall: Pointer scores every retrieved passage against the question and the
best one is the answer when its score is at least the answer cut-off, otherwise the library has no answer. There is no
second judge; the calling agent words the final answer from the returned proof line and score.
"""

import math
import os
import re

from symbiknow import senses

# Ask: the top Pointer score must reach this to count as an answer; below it the answer is "not found".
# Measured on Ben's 152 real questions + 90 trick questions (absent thing / near miss / wrong premise), candidates
# from the app's hybrid search on Eyes: 3.0 keeps 119/152 right answers on top (cut 0: 127) and refuses 73/90 tricks
# (81%); 4.0 keeps 105 and refuses 82/90; 5.0 keeps 86 and refuses 88/90. SYMBIKNOW_ANSWER_LOGIT overrides it.
ANSWER_LOGIT = 3.0
# Ask retrieves this many files (every passage of each is scored); callers may ask for up to MAX_ASK_LIMIT, the same
# window search allows. A bigger question just takes longer.
ASK_LIMIT = 10
SEARCH_PASSAGES_PER_FILE = 2
MAX_ASK_LIMIT = 100


def _cap():
    raw = os.getenv("SYMBIKNOW_POINTER_CAP", "0")
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_CAP must be a whole number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_POINTER_CAP must be at least 0, got {value}")
    return value


def _per_file():
    raw = os.getenv("SYMBIKNOW_POINTER_PER_FILE", str(SEARCH_PASSAGES_PER_FILE))
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_PER_FILE must be a whole number, got {raw!r}") from None
    if value < 1:
        raise ValueError(f"SYMBIKNOW_POINTER_PER_FILE must be at least 1, got {value}")
    return value


def answer_logit():
    """The answer cut-off in force: SYMBIKNOW_ANSWER_LOGIT when set, else ANSWER_LOGIT."""
    raw = os.getenv("SYMBIKNOW_ANSWER_LOGIT", "").strip()
    if not raw:
        return ANSWER_LOGIT
    try:
        value = float(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_ANSWER_LOGIT must be a number, got {raw!r}") from None
    if not math.isfinite(value):
        raise ValueError(f"SYMBIKNOW_ANSWER_LOGIT must be a finite number, got {raw!r}")
    return value


def _score(query, pairs):
    from symbiknow.search.metrics import add, stage

    with stage("pointer"):
        values = senses.pointer_scores(query, [(m["filename"], e["text"]) for m, e in pairs])
    add("pointer_passages", len(values))
    return {id(e): float(s) for (_, e), s in zip(pairs, values)}


def score_all(query, matches, scope=None):
    """{id(passage): Pointer score} for EVERY retrieved text passage (the cap does not apply), or None when Pointer is
    unavailable. The passage objects must be the ones the caller keeps, since scores are keyed by identity.
    scope: evidence_ids to score; None scores them all."""
    if not senses.available("pointer"):
        return None
    # A passage without text (an image's pixels) has nothing to score and can never be the answer.
    pairs = [(m, e) for m in matches for e in m["evidence"] if (e.get("text") or "").strip()
             and (scope is None or e["evidence_id"] in scope)]
    return _score(query, pairs) if pairs else {}


def resort(query, matches, scores=None):
    """Return matches re-sorted by Pointer. Unscored passages (beyond the cap) keep retrieval order after the rest.

    scores: the result of score_all for these same matches, so a caller that also answers scores only once."""
    if not matches or not senses.available("pointer"):
        return matches
    if scores is not None:
        by_id = scores
    else:
        # A plain search re-sorts files by their best passage, so only each file's top retrieved passages are read
        # (Ask scores every passage). Stress test 2026-11-26: reading all ~60 passages made every semantic/hybrid
        # search take ~2 s and capped the app at 0.5 searches/s.
        cap = _cap()
        flat = [(m, e) for m in matches for e in m["evidence"][:_per_file()] if (e.get("text") or "").strip()]
        by_id = _score(query, flat[:cap] if cap else flat)
    last = float("-inf")
    out = []
    for position, match in enumerate(matches):
        evidence = sorted(enumerate(match["evidence"]), key=lambda item: (-by_id.get(id(item[1]), last), item[0]))
        best = max((by_id[id(e)] for _, e in evidence if id(e) in by_id), default=None)
        retrieval = dict(match.get("retrieval", {}), pointer_score=best)
        out.append((position, {**match, "evidence": [e for _, e in evidence], "retrieval": retrieval}))
    out.sort(key=lambda item: (-(item[1]["retrieval"]["pointer_score"]
                                 if item[1]["retrieval"]["pointer_score"] is not None else last), item[0]))
    return [match for _, match in out]


def judge(matches, scores, lines=None):
    """Local answer from Pointer scores. Returns (matches, answer) and gives every scored match an answer_check.

    answer_check: status "answers" when the match's best passage reaches the cut-off, else "related"; score and
    evidence_id of that best passage; answering lists every passage of the match at or above the cut-off, best first.
    lines ({id(passage): (score, line)} from score_lines) adds the best line to answering entries and to the answer.
    answer: "answered" (best passage overall reaches the cut-off, with its document, version, evidence_id and score),
    "not_found" (it does not; score is the best one seen) or "unavailable" (Pointer is off or its weights are missing:
    no passage was scored, retrieval still stands)."""
    lines = lines or {}
    if scores is None:
        reason = senses.stats()["pointer"]["reason"] or "Pointer could not score the passages"
        return matches, {"status": "unavailable", "reason": f"Pointer is unavailable: {reason}"}
    cutoff = answer_logit()
    top = None
    for match in matches:
        scored = sorted(((scores[id(p)], i, p) for i, p in enumerate(match["evidence"]) if id(p) in scores),
                        key=lambda item: (-item[0], item[1]))
        if not scored:
            continue
        best = (scored[0][0], scored[0][2])
        match["answer_check"] = {"status": "answers" if best[0] >= cutoff else "related",
                                 "score": best[0], "evidence_id": best[1]["evidence_id"]}
        if best[0] >= cutoff:
            match["answer_check"]["answering"] = [
                {"evidence_id": p["evidence_id"], "score": s, **({"line": lines[id(p)][1]} if id(p) in lines else {})}
                for s, _, p in scored if s >= cutoff]
        if top is None or best[0] > top[0]:
            top = (best[0], match, best[1])
    if top is None:
        return matches, {"status": "not_found", "reason": "No passage was retrieved for this question"}
    score, match, passage = top
    if score >= cutoff:
        answer = {"status": "answered", "document_id": match["document_id"], "version": match["version"],
                  "evidence_id": passage["evidence_id"], "score": score,
                  "reason": f"Best passage scored {score:.3f}, at or above the cut-off {cutoff:g}"}
        if id(passage) in lines:
            answer["line"] = lines[id(passage)][1]
        return matches, answer
    return matches, {"status": "not_found", "score": score,
                     "reason": f"Best passage scored {score:.3f}, below the cut-off {cutoff:g}; nothing was confirmed, "
                               "so read the closest passages in matches"}


def confirm(matches, answer):
    """After the final current-version check: an answer whose passage changed or disappeared cannot stand."""
    if answer.get("status") != "answered":
        return answer
    for match in matches:
        check = match.get("answer_check") or {}
        if (match["document_id"] == answer["document_id"] and match["version"] == answer["version"]
                and check.get("evidence_id") == answer["evidence_id"]):
            return answer
    return {"status": "unavailable",
            "reason": "The answering passage changed or was removed while answering; ask again"}


def newer(matches, answer):
    """Other files that also answer (at or above the cut-off) and speak for a later date than the answer's file,
    newest first: the answer may be an old value that a newer document replaced. Empty when there are none."""
    if answer.get("status") != "answered":
        return []
    by_id = {m["document_id"]: m for m in matches}
    base = (by_id.get(answer["document_id"], {}).get("dated") or {}).get("date")
    if not base:
        return []
    found = [{"document_id": m["document_id"], "version": m["version"], "filename": m.get("filename", ""),
              "evidence_id": m["answer_check"]["evidence_id"], "score": m["answer_check"]["score"],
              "date": m["dated"]["date"]}
             for m in matches
             if m["document_id"] != answer["document_id"] and (m.get("answer_check") or {}).get("status") == "answers"
             and (m.get("dated") or {}).get("date", "") > base]
    return sorted(found, key=lambda item: item["date"], reverse=True)


# A second question inside one Ask: ", and what ...", "; how ...", or a second sentence after "?". Pointer reads one
# question at a time, so "What does X use, and what does Y run on?" scored each passage against a mix of both and
# answered neither (2 of 28 agent questions, 2026-11-27). "How do A and B compare?" is one question and stays whole.
_QUESTION_WORD = r"(?:what|which|who|whom|whose|when|where|why|how|is|are|was|were|does|do|did|can|could|should|will)"
# A bare comma before a question word stays: "Who drives the chat, when the Chief delegates?" is one question.
_SPLIT = re.compile(rf"(?:\?\s+|;\s*|,?\s+and\s+(?={_QUESTION_WORD}\b))", re.IGNORECASE)
MAX_PARTS = 4


def parts(query):
    """The separate questions inside one Ask, in order; [query] when it is a single question. A part needs at least
    four words, otherwise the split is undone: "and is it current?" leans on the question before it."""
    pieces = [p.strip(" ,;") for p in _SPLIT.split(query.strip()) if p and p.strip(" ,;?")]
    if len(pieces) < 2 or len(pieces) > MAX_PARTS or any(len(p.split()) < 4 for p in pieces):
        return [query]
    return [p if p.endswith("?") else p + "?" for p in pieces]


def score_parts(questions, matches, scopes=None):
    """(best score per passage over all parts, one score map per part), keyed like score_all; None when Pointer is
    unavailable. One question is scored once, exactly as score_all.

    scopes: one set of evidence_ids per part, the passages that part's own retrieval found (None: every passage).
    A part's map then holds only its own passages; a passage counts with its best score over the parts that read it."""
    if len(questions) == 1:
        scores = score_all(questions[0], matches)
        return scores, None if scores is None else [scores]
    per_part = [score_all(q, matches, None if scopes is None else scope)
                for q, scope in zip(questions, scopes or [None] * len(questions))]
    if per_part[0] is None:
        return None, None
    return combine(per_part), per_part


def combine(per_part):
    """{id(passage): best score over the parts that scored it}."""
    combined = {}
    for part in per_part:
        for key, value in part.items():
            combined[key] = max(value, combined.get(key, value))
    return combined


def part_answers(questions, matches, per_part):
    """For a split Ask: the best passage for each part and whether it reaches the cut-off."""
    cutoff = answer_logit()
    out = []
    for question, scores in zip(questions, per_part):
        best = None
        for match in matches:
            for passage in match["evidence"]:
                score = scores.get(id(passage))
                if score is not None and (best is None or score > best[0]):
                    best = (score, match, passage)
        if best is None:
            out.append({"question": question, "status": "not_found"})
            continue
        score, match, passage = best
        out.append({"question": question, "status": "answered" if score >= cutoff else "not_found",
                    "document_id": match["document_id"], "version": match["version"],
                    "evidence_id": passage["evidence_id"], "score": score})
    return out


# Ask also reads single lines. A passage that is a long list or table scores as a whole, so the one bullet that answers
# drowns ("never clear data/temp as a whole" among six rules). Pointer scores each line of the best LINE_PASSAGES
# passages, and a passage counts with its best line. 156 checked agent questions (2026-11-27): confirmed right
# 75 -> 82 of 128 (agent-task 9 -> 13 of 27, two-part 9 -> 11 of 18), traps refused 22 -> 21 of 28. The lines of the
# best 10 passages are as good as the best 20 (84 and 84 of 128 with 128-word windows) at 1.37 s against 1.78 s.
# Lean ORT Ask default 5 (was 10): half the line-scoring work; SYMBIKNOW_POINTER_LINES restores 10 when needed.
LINE_PASSAGES = 5
# Hard ceiling on (passage, line) pairs scored per question part (0 = no ceiling). Stops a long handbook from
# turning one Ask into hundreds of cross-encoder calls.
LINE_CAP = 48
_LINE_BREAK = re.compile(r"(?<=[.;])\s+(?=[A-Z0-9*`(-])")


def _line_passages():
    raw = os.getenv("SYMBIKNOW_POINTER_LINES", str(LINE_PASSAGES))
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_LINES must be a whole number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_POINTER_LINES must be at least 0, got {value}")
    return value


def _line_cap():
    raw = os.getenv("SYMBIKNOW_POINTER_LINE_CAP", str(LINE_CAP))
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(f"SYMBIKNOW_POINTER_LINE_CAP must be a whole number, got {raw!r}") from None
    if value < 0:
        raise ValueError(f"SYMBIKNOW_POINTER_LINE_CAP must be at least 0, got {value}")
    return value


def lines_of(text):
    """The lines and sentences of a passage that are long enough to answer alone (four words or more)."""
    out = []
    for raw in text.split("\n"):
        for piece in _LINE_BREAK.split(raw):
            piece = piece.strip(" -*")
            if len(piece.split()) >= 4:
                out.append(piece)
    return out


def score_lines(questions, matches, per_part):
    """Score the lines of the best passages for every part; a part's passage score rises to its best line.
    Returns {id(passage): (score, line)} for the passages whose lines were read. per_part is changed in place."""
    top = _line_passages()
    if not top or not per_part:
        return {}
    from symbiknow.search.metrics import add, stage

    best_of = combine(per_part)
    passages = {id(e): (m, e) for m in matches for e in m["evidence"] if id(e) in best_of}
    chosen = sorted(passages, key=lambda key: -best_of[key])[:top]
    # A passage that is one line already has its score. Cap keeps Ask latency bounded on long docs.
    cap = _line_cap()
    jobs = []
    for key in chosen:
        for line in lines_of(passages[key][1]["text"]):
            if line == passages[key][1]["text"].strip():
                continue
            jobs.append((key, line))
            if cap and len(jobs) >= cap:
                break
        if cap and len(jobs) >= cap:
            break
    best = {}
    for question, part in zip(questions, per_part):
        # Each part reads the lines of the chosen passages it scored itself.
        own = [(key, line) for key, line in jobs if key in part]
        if not own:
            continue
        with stage("pointer_lines"):
            values = senses.pointer_scores(question, [(passages[key][0]["filename"], line) for key, line in own])
        add("pointer_lines", len(values))
        for (key, line), value in zip(own, values):
            value = float(value)
            part[key] = max(part[key], value)
            if key not in best or value > best[key][0]:
                best[key] = (value, line)
    return best
