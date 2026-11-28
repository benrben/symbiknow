"""Shared search operations used by HTTP, MCP and local jobs.

Transport adapters project these results; current originals and every evidence
and relationship dependency are revalidated in a distinct protected final read.
"""

import json
import time

from symbiknow.core.contracts import DomainResult

RETRIEVAL_ATTEMPTS = 4  # waits 0.05 + 0.1 + 0.2 s at most between tries


class SearchService:
    def __init__(self, context):
        self.context = context

    def retrieve(
        self,
        query: str,
        mode: str = "hybrid",
        limit: int = 10,
        folder: str | None = None,
        group: str | None = None,
        evaluate: bool = False,
        on_retrieved=None,
    ) -> DomainResult:
        """Retrieve current-version evidence and relevance explanations; optionally answer locally (Ask).

        mode is semantic, keyword, hybrid, grep, or answer (hybrid plus the local answer).
        evaluate=True (and answer mode) has the Pointer sense score every retrieved passage against the question:
        answer.status is "answered" with the best passage's document, version, evidence_id and score when that score
        reaches the cut-off (search/pointer.py ANSWER_LOGIT), "not_found" when it does not, or "unavailable" when
        Pointer is off. Each match then carries answer_check (answers or related). Retrieval always still returns its
        matches. Logical folder/group filters are metadata. Images are searched by their description.
        """
        if mode == "answer":
            mode, evaluate = "hybrid", True
        if (
            not query.strip()
            or mode not in ("semantic", "keyword", "hybrid", "grep")
            or not 1 <= limit <= 100
        ):
            raise self.context.search_error(
                "Use a nonempty query, valid mode and limit between 1 and 100"
            )
        if self.context.STORAGE_ONLY:
            return DomainResult(
                {
                    "matches": [],
                    "status": "indexing_disabled",
                    "answer": {"status": "unavailable", "reason": "Storage-only mode"}
                    if evaluate else {"status": "not_requested"},
                }
            )
        from symbiknow.search.index import IndexChangedError
        from symbiknow.search import pointer

        # find_documents releases INDEX_LOCK while embedding, then validates its
        # current-version rows. An outer lock would serialize unrelated searches.
        from symbiknow.search.metrics import add, stage

        scores = per_part = None
        # Ask splits a question that holds several ("What does X use, and what does Y run on?"): each part is
        # retrieved and scored on its own, so neither half drowns the other (search/pointer.py parts).
        questions = pointer.parts(query) if evaluate else [query]

        def find(text):
            # A few bounded retries for concurrent ingestion; never return a mixed-version snapshot. One retry failed
            # 7% of searches while files were saved every few seconds (stress test 2026-11-26): each save changes the
            # index several times (commit, evidence, change list).
            for attempt in range(RETRIEVAL_ATTEMPTS):
                try:
                    return self.context.evidence.find_documents(text, mode, limit, folder, group, defer_links=True)
                except IndexChangedError:
                    if attempt == RETRIEVAL_ATTEMPTS - 1:
                        raise self.context.search_error(
                            "The library is changing during retrieval. Retry this search after indexing finishes."
                        ) from None
                    add("retrieval_retries", 1)
                    time.sleep(0.05 * 2 ** attempt)

        with stage("retrieval"):
            scopes = None
            if len(questions) > 1:
                # Each part is retrieved on its own and Pointer reads each part against only the passages its own
                # retrieval found. 22 split questions of the 156 checked agent questions (2026-11-27): the same 14
                # right and 30/40 quotes confirmed as when every part read every passage of the whole question's
                # and both parts' files, at 144 instead of 289 passages (Pointer 3.0 -> 1.7 s), one search fewer.
                found = [find(part) for part in questions]
                scopes = [_evidence_ids(part) for part in found]
                matches = _merge(*found)
            else:
                matches = find(query)
            # Pointer scores each retrieved passage once (per part); the same scores re-sort and answer.
            lines = {}
            if evaluate:
                scores, per_part = pointer.score_parts(questions, matches, scopes)
                if per_part:
                    lines = pointer.score_lines(questions, matches, per_part)
                    if len(per_part) > 1:
                        scores = pointer.combine(per_part)
            if mode in ("semantic", "hybrid"):
                matches = pointer.resort(query, matches, scores)
        if on_retrieved:
            on_retrieved(matches)
        answer = {"status": "not_requested"}
        split = None
        if evaluate:
            matches, answer = pointer.judge(matches, scores, lines)
            if per_part and len(questions) > 1:
                split = pointer.part_answers(questions, matches, per_part)
        matches, revision = self.refresh(matches, folder, group)
        if evaluate:
            answer = pointer.confirm(matches, answer)
            if split:
                answer["parts"] = _confirm_parts(matches, split)
            if newer := pointer.newer(matches, answer):
                answer["newer"] = newer
        return DomainResult(
            {
                "matches": matches,
                "status": "ok",
                "answer": answer,
                "indexing": {
                    "processing": self.context.processing.is_set(),
                    "queued_uploads": self.context.pending.qsize(),
                    "retry_documents": len(self.context.retry_ids),
                },
            }
        )

    def refresh(self, matches, folder, group, expected_revision=None):
        # Refresh display metadata after model latency, and validate every
        # returned evidence reference against the still-current stored passage.
        from symbiknow.brain import access
        from symbiknow.search.index import revisions
        from symbiknow.search.dates import stated_date

        from time import perf_counter
        from symbiknow.search.metrics import add, stage

        waiting = perf_counter()
        with self.context.snapshots.read() as snapshot:
            add("final_lock_wait_seconds", perf_counter() - waiting)
            if (
                expected_revision is not None
                and revisions(self.context.DATA_DIR) != expected_revision
            ):
                raise self.context.search_error(
                    "Continuation invalidated by index/organization changes; restart search"
                )
            add("final_lock_acquisitions", 1)
            refreshed = []
            states = self.context.evidence.document_statuses(
                {match["document_id"] for match in matches}
            )
            target_ids = {
                link["document_id"]
                for state in states.values()
                for link in json.loads(state.get("links_json", "[]"))
            } - states.keys()
            if target_ids:
                states.update(self.context.evidence.document_statuses(target_ids))
            with stage("final_heads"):
                heads = snapshot.heads_many(list(states.keys()))
                # Brain mode: who saved each version (the head metadata is already loaded by the call above).
                writers = {identity: dict(head["written_by"]) for identity, head in
                           snapshot.metadata_many([m["document_id"] for m in matches]).items()
                           if head and head.get("written_by")}

            def final_head(identity, role="final"):
                # Role counts include final relationship endpoints separately.
                # Reuse only inside the cross-process storage snapshot; every
                # supported writer is excluded until final publication completes.
                add(role + "_head_checks", 1)
                return heads.get(identity)

            requested = []
            for match in matches:
                identity, version = match["document_id"], match["version"]
                refs = [r.get("evidence_id") for r in match.get("evidence", [])]
                requested.extend((identity, version, ref) for ref in refs)
                # The first passage holds the title and any "Updated:" line (search/dates.py).
                requested.append((identity, version, f"{identity}:{version}:t0"))
                for link in json.loads(states.get(identity, {}).get("links_json", "[]")):
                    requested.append((identity, version, link.get("source_chunk_id")))
                    requested.append(
                        (link["document_id"], link["version"], link.get("target_chunk_id"))
                    )
            with stage("final_evidence"):
                passages = self.context.evidence.resolve_evidence_many(requested)

            def resolve(document_id, version, evidence_id):
                return passages.get((document_id, str(version), evidence_id))

            for match in matches:
                row = states.get(match["document_id"])
                if (
                    row is None
                    or row["status"] != "indexed"
                    or row["indexed_version"] != match["version"]
                    or row["version"] != match["version"]
                    or final_head(match["document_id"]) != match["version"]
                ):
                    continue
                if folder is not None and not (
                    row["folder"] == folder or (folder and row["folder"].startswith(folder + " / "))
                ):
                    continue
                if not access.can_read(row["folder"]):
                    continue
                if group is not None and group not in row["groups"]:
                    continue
                match.update(
                    folder=row["folder"],
                    groups=row["groups"],
                    created_at=row.get("created_at", ""),
                    organization_status=row["organization_status"],
                )
                if writers.get(match["document_id"]):
                    match["written_by"] = writers[match["document_id"]]
                head = resolve(match["document_id"], match["version"], f"{match['document_id']}:{match['version']}:t0")
                if dated := stated_date(match.get("filename", ""), (head or {}).get("text", ""), match["created_at"]):
                    match["dated"] = dated
                match["links"] = [
                    dict(link, filename=states[link["document_id"]]["filename"])
                    for link in json.loads(row.get("links_json", "[]"))
                    if link["document_id"] in states
                    and access.can_read(states[link["document_id"]]["folder"])
                    and states[link["document_id"]]["version"] == link["version"]
                    and states[link["document_id"]]["indexed_version"] == link["version"]
                    and states[link["document_id"]]["status"] == "indexed"
                    and link.get("source_version") == match["version"]
                    and final_head(link["document_id"], "final_relationship") == link["version"]
                    and resolve(match["document_id"], match["version"], link.get("source_chunk_id"))
                    and resolve(link["document_id"], link["version"], link.get("target_chunk_id"))
                ]
                changed = row.get("evidence_revision", "") != match.get("evidence_revision", "")
                match["evidence_revision"] = row.get("evidence_revision", "")
                # Validate retrieval windows too, including evaluate=False searches.
                for passage in match.get("evidence", []):
                    current = resolve(
                        match["document_id"], match["version"], passage.get("evidence_id")
                    )
                    if not current or current.get("text") != passage.get("text"):
                        changed = True
                if changed:
                    # A score was computed on text that is no longer current.
                    match.pop("answer_check", None)
                    match["evidence"] = [
                        current
                        for passage in match.get("evidence", [])
                        if (
                            current := resolve(
                                match["document_id"],
                                match["version"],
                                passage.get("evidence_id"),
                            )
                        )
                    ]
                refreshed.append(match)
            matches = refreshed
            revision = revisions(self.context.DATA_DIR)
        return matches, revision


def _evidence_ids(matches):
    return {e["evidence_id"] for m in matches for e in m["evidence"]}


def _merge(first, *more):
    """Matches of each retrieval in order: a file found twice keeps one entry with every passage."""
    by_id, out = {}, []
    for matches in (first, *more):
        for match in matches:
            seen = by_id.get(match["document_id"])
            if seen is None:
                # A copy with its own passage list: retrieval results are never changed in place.
                seen = by_id[match["document_id"]] = {**match, "evidence": list(match["evidence"])}
                out.append(seen)
            elif seen["version"] == match["version"]:
                known = {e["evidence_id"] for e in seen["evidence"]}
                seen["evidence"].extend(e for e in match["evidence"] if e["evidence_id"] not in known)
    return out


def _confirm_parts(matches, split):
    """After the final current-version check: a part whose passage changed or disappeared cannot stand."""
    present = {(m["document_id"], m["version"], e["evidence_id"]) for m in matches for e in m.get("evidence", [])}
    return [part if part.get("status") != "answered"
            or (part["document_id"], part["version"], part["evidence_id"]) in present
            else {"question": part["question"], "status": "unavailable"} for part in split]
