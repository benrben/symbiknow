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

        scores = None
        with stage("retrieval"):
            # A few bounded retries for concurrent ingestion; never return a mixed-version snapshot. One retry failed
            # 7% of searches while files were saved every few seconds (stress test 2026-11-26): each save changes the
            # index several times (commit, evidence, change list).
            for attempt in range(RETRIEVAL_ATTEMPTS):
                try:
                    matches = self.context.evidence.find_documents(
                        query, mode, limit, folder, group, defer_links=True
                    )
                    break
                except IndexChangedError:
                    if attempt == RETRIEVAL_ATTEMPTS - 1:
                        raise self.context.search_error(
                            "The library is changing during retrieval. Retry this search after indexing finishes."
                        ) from None
                    add("retrieval_retries", 1)
                    time.sleep(0.05 * 2 ** attempt)
            # Pointer scores each retrieved passage once; the same scores re-sort and answer.
            if evaluate:
                scores = pointer.score_all(query, matches)
            if mode in ("semantic", "hybrid"):
                matches = pointer.resort(query, matches, scores)
        if on_retrieved:
            on_retrieved(matches)
        answer = {"status": "not_requested"}
        if evaluate:
            matches, answer = pointer.judge(matches, scores)
        matches, revision = self.refresh(matches, folder, group)
        if evaluate:
            answer = pointer.confirm(matches, answer)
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
                if group is not None and group not in row["groups"]:
                    continue
                match.update(
                    folder=row["folder"],
                    groups=row["groups"],
                    created_at=row.get("created_at", ""),
                    organization_status=row["organization_status"],
                )
                head = resolve(match["document_id"], match["version"], f"{match['document_id']}:{match['version']}:t0")
                if dated := stated_date(match.get("filename", ""), (head or {}).get("text", ""), match["created_at"]):
                    match["dated"] = dated
                match["links"] = [
                    dict(link, filename=states[link["document_id"]]["filename"])
                    for link in json.loads(row.get("links_json", "[]"))
                    if link["document_id"] in states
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
