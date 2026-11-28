"""Compact pages of a fully validated result window: whole passages, only the ones that matter."""

import copy
import json

# A safety net against a runaway result, not a reading limit: passages are never cut, and a real result (100 files,
# every answering passage whole) stays far below it. Past it, the rest arrives on the next page.
COMPACT_BYTES = 8 * 1024 * 1024
# Complete SDK CallToolResult (JSON text + structuredContent) carries the page twice.
SDK_RESULT_BYTES = 2 * COMPACT_BYTES + 64 * 1024


def _payload_bytes():
    return COMPACT_BYTES - 3072  # metrics and bounded continuation token


def _bytes(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())


def _short(value, budget):
    return str(value).encode()[:budget].decode("utf-8", errors="ignore")


def _entry(original):
    match = {
        k: copy.deepcopy(original[k])
        for k in (
            "document_id",
            "version",
            "filename",
            "mime_type",
            "created_at",
            "dated",
            "folder",
            "groups",
            "status",
            "organization_status",
            "retrieval",
            "written_by",  # brain mode only
        )
        if k in original
    }
    for key in ("filename", "folder", "mime_type"):
        if key in match:
            match[key] = _short(match[key], 512)
    match["groups"] = [_short(g, 120) for g in match.get("groups", [])[:8]]
    check = original.get("answer_check")
    if check:
        match["answer_check"] = copy.deepcopy(check)
    rows = {r["evidence_id"]: r for r in original.get("evidence", [])}
    # Ask: the best passage, then every other passage of this file that reached the cut-off, whole.
    # A plain search shows the first passage with text.
    best = (check or {}).get("evidence_id")
    answering = {a["evidence_id"]: a["score"] for a in (check or {}).get("answering", [])}
    if best in rows:
        chosen = [best] + [ref for ref in answering if ref != best and ref in rows]
    elif rows:
        chosen = [next((ref for ref, row in rows.items() if row.get("text")), next(iter(rows)))]
    else:
        chosen = []
    match["evidence"] = []
    for ref in chosen:
        row = rows[ref]
        passage = {
            "evidence_id": ref,
            "version": original["version"],
            "basis": row.get("basis"),
            "roles": ["answer"] if ref in answering or (ref == best and check.get("status") == "answers") else [],
            "text": row.get("text", ""),
        }
        if ref in answering or ref == best:
            passage["score"] = answering.get(ref, check.get("score"))
        if headings := (row.get("provenance") or {}).get("headings"):
            passage["headings"] = headings
        match["evidence"].append(passage)
    match["omissions"] = {
        "passages": len(rows) - len(match["evidence"]),
        "metadata_bounded": True,
    }
    return match


def project_search(result, detail="compact", *, offset=0, continuation=None):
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
    if _bytes(out) > _payload_bytes():
        raise ValueError("Compact metadata exceeds budget; repeat with detail=full")
    for original in originals[offset:]:
        entry = _entry(original)
        out["matches"].append(entry)
        if _bytes(out) > _payload_bytes():
            out["matches"].pop()
            if out["matches"]:
                break
            raise ValueError("One match exceeds the compact page; repeat with detail=full")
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
