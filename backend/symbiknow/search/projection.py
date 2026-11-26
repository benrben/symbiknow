"""Useful compact pages of a bounded, fully validated result window."""

from bisect import bisect_left
import copy
import json
import re

COMPACT_BYTES = 32 * 1024
# Complete SDK CallToolResult (JSON text + structuredContent), not HTTP wire bytes.
SDK_RESULT_BYTES = 128 * 1024
_PAYLOAD_BYTES = COMPACT_BYTES - 3072  # metrics and bounded continuation token


def _bytes(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())


def _short(value, budget):
    return str(value).encode()[:budget].decode("utf-8", errors="ignore")


EXCERPT_BYTES = 384


def _query_terms(query):
    # Short words are mostly stopwords; numbers and identifiers are kept at any length.
    terms = {t for t in re.findall(r"\w+", query.casefold()) if len(t) > 2 or t.isdigit()}
    return sorted(terms)


def _excerpt(text, query, budget=EXCERPT_BYTES):
    """The passage region richest in rare query terms; the head when nothing matches.

    Returns (excerpt, character offset in text). An evaluated window can be longer
    than the compact budget, and the answer-bearing sentence is often not its first.
    """
    if not query or len(text.encode()) <= budget:
        return _short(text, budget), 0
    lowered = text.casefold()
    positions = {}
    for term in _query_terms(query):
        # A number must match whole (12345 is not 123456); words may carry inflections
        # or attached prefixes (including Hebrew), so they match as substrings.
        pattern = rf"(?<!\d){re.escape(term)}(?!\d)" if term.isdigit() else re.escape(term)
        found = [m.start() for m in re.finditer(pattern, lowered)]
        if found:
            positions[term] = found
    if not positions:
        return _short(text, budget), 0
    width = max(1, int(budget * len(text) / len(text.encode())))
    lead = width // 4

    def score(start):
        # Rare terms dominate: one exact identifier outweighs many repeated words.
        # Count only terms that leave room for the sentence that follows them.
        return sum(
            1 / len(found)
            for found in positions.values()
            if (i := bisect_left(found, start)) < len(found) and found[i] < start + width - lead
        )

    # Each anchor puts one hit a short lead into the window. Ties prefer the anchor
    # built on the rarer term, then the earlier position.
    anchors = {}
    for found in positions.values():
        for p in found[:400]:
            anchor = max(0, p - lead)
            anchors[anchor] = max(anchors.get(anchor, 0), 1 / len(found))
    start = max(anchors, key=lambda s: (score(s), anchors[s], -s))
    if start:
        # Begin at a line or word boundary when one is close.
        boundary = max(text.rfind("\n", start - 48, start), text.rfind(" ", start - 24, start))
        start = boundary + 1 if boundary >= 0 else start
    return _short(text[start:], budget), start


def _entry(original, query=None):
    match = {
        k: copy.deepcopy(original[k])
        for k in (
            "document_id",
            "version",
            "filename",
            "mime_type",
            "created_at",
            "folder",
            "groups",
            "status",
            "organization_status",
            "retrieval",
        )
        if k in original
    }
    for key in ("filename", "folder", "mime_type"):
        if key in match:
            match[key] = _short(match[key], 512)
    match["groups"] = [_short(g, 120) for g in match.get("groups", [])[:8]]
    check = original.get("answer_check")
    if check:
        match["answer_check"] = {key: check[key] for key in ("status", "score", "evidence_id") if key in check}
    rows = {r["evidence_id"]: r for r in original.get("evidence", [])}
    # The passage Pointer chose leads; a plain search shows the first passage.
    best = (check or {}).get("evidence_id")
    selected = [rows[best]] if best in rows else (
        [next((row for row in rows.values() if row.get("text")), next(iter(rows.values())))] if rows else [])
    match["evidence"] = []
    for row in selected:
        ref = row["evidence_id"]
        text = row.get("text", "")
        excerpt, offset = _excerpt(text, query)
        match["evidence"].append(
            {
                "evidence_id": ref,
                "version": original["version"],
                "basis": row.get("basis"),
                "roles": ["answer"] if check and check.get("status") == "answers" and ref == best else [],
                "text": excerpt,
                # Character offset of this excerpt within the stored passage.
                "text_start": offset,
                "excerpt_truncated": len(excerpt) < len(text),
            }
        )
    match["omissions"] = {
        "passages": len(rows) - len(match["evidence"]),
        "metadata_bounded": True,
    }
    return match


def project_search(result, detail="compact", *, offset=0, continuation=None, query=None):
    if detail == "full":
        return copy.deepcopy(result)
    if detail != "compact":
        raise ValueError("detail must be compact or full")
    out = {k: copy.deepcopy(v) for k, v in result.items() if k != "matches"}
    out.update(detail="compact", matches=[])
    originals = result.get("matches", [])
    if not 0 <= offset <= len(originals):
        raise ValueError("Invalid continuation offset; restart search")
    out["page"] = {
        "offset": offset,
        "returned_count": 0,
        "window_count": len(originals),
        "has_more": False,
        "continuation": None,
        "consistency": "restart on index/organization change or changed OCFL heads",
    }
    out["omissions"] = {
        "diagnostics": "use detail=full for every passage and score",
        "passages": 0,
        "matches": 0,
        "metadata_bounded": True,
        "response_budget_bytes": COMPACT_BYTES,
        "sdk_result_budget_bytes": SDK_RESULT_BYTES,
    }
    if _bytes(out) > _PAYLOAD_BYTES:
        raise ValueError("Compact metadata exceeds budget; repeat with detail=full")
    for original in originals[offset:]:
        entry = _entry(original, query)
        out["matches"].append(entry)
        if _bytes(out) > _PAYLOAD_BYTES:
            out["matches"].pop()
            if out["matches"]:
                break
            # Pathological entry: explicit diagnostic with consistent bounded citations.
            for row in entry["evidence"]:
                row["text"] = _short(row["text"], 128)
                row["excerpt_truncated"] = True
            entry["omissions"]["diagnostics"] = "oversized entry; use detail=full"
            out["matches"].append(entry)
            if _bytes(out) > _PAYLOAD_BYTES:
                raise ValueError("Compact entry exceeds budget; repeat with detail=full")
        out["omissions"]["passages"] += entry["omissions"]["passages"]
    next_offset = offset + len(out["matches"])
    remaining = len(originals) - next_offset
    out["omissions"]["matches"] = remaining
    out["page"].update(returned_count=len(out["matches"]), has_more=bool(remaining))
    if remaining:
        out["page"]["continuation"] = continuation(next_offset) if continuation else None
        if continuation is None:
            out["page"]["instructions"] = "use search continuation or detail=full"
    return out
