import type { Doc, SearchAnswer } from "../../shared/api/client";

export function sortSearchMatches(matches: Doc[], sort: string, descending: boolean) {
  if (sort === "relevance") return matches;
  return [...matches].sort((a, b) => {
    let order: number;
    if (sort === "date") {
      const left = Date.parse(a.created_at || ""), right = Date.parse(b.created_at || "");
      // Unknown dates stay last in both directions, without replacing them with today's date.
      if (!Number.isFinite(left) || !Number.isFinite(right)) {
        return Number(!Number.isFinite(left)) - Number(!Number.isFinite(right));
      }
      order = left - right;
    } else {
      const field = sort === "type" ? "mime_type" : "filename";
      order = a[field].localeCompare(b[field], undefined, { numeric: true });
    }
    return descending ? -order : order;
  });
}

export function reconcileSearchMatches(
  matches: Doc[],
  documents: Doc[],
  scopeReady: boolean,
  folder?: string,
  group?: string,
) {
  if (!scopeReady) return matches;
  const currentById = new Map(documents.map((d) => [d.document_id, d]));
  return matches.flatMap((match) => {
    const current = currentById.get(match.document_id);
    // A browse page (including Recent) is not the authority on search membership.
    // Absence here cannot invalidate a version-checked backend search result.
    if (!current) return [match];
    if (
      current.version !== match.version ||
      (current.status && current.status !== "indexed") ||
      !(
        folder === undefined ||
        current.folder === folder ||
        (!!folder && current.folder?.startsWith(folder + " / "))
      ) ||
      (group && !current.groups?.includes(group))
    )
      return [];
    return [
      {
        ...match,
        folder: current.folder,
        groups: current.groups,
        organization_status: current.organization_status,
      },
    ];
  });
}

export function unavailableAnswerMessage() {
  return {
    title: "Answer checking unavailable",
    body: "Answer checking is not available right now, so these files are not checked. This does not mean the answer is missing. Switch to Search to browse related files.",
  };
}

// Presentation only: the backend decides whether an answer was found.
export function emptySearchMessage(
  answer: SearchAnswer,
  evaluate: boolean,
  unavailable: boolean,
) {
  if (!evaluate)
    return {
      title: "No matching files",
      body: "Try different words, another mode, or a broader scope.",
    };
  if (unavailable) return unavailableAnswerMessage();
  if (answer.status === "not_found")
    return {
      title: "Not found in your files",
      body: "No file in this scope states it. Try different words or a wider scope.",
    };
  return {
    title: "No matching files",
    body: "Try different words, another mode, or a broader scope.",
  };
}

/** A plain hint for how sure the local check is. The score is a raw model score, so it is never shown as a percentage. */
export function answerSureness(score?: number) {
  if (typeof score !== "number" || !Number.isFinite(score)) return "";
  if (score >= 6) return "Very sure";
  if (score >= 4.5) return "Fairly sure";
  return "Close call: read the passage to be sure";
}

// Cosine distance of the best semantic match at or beyond which nothing is a
// strong match. Calibrated on the current embedding model: gibberish queries
// bottom out near 0.32, real topics reach 0.16-0.28. It only changes a notice;
// results are never hidden.
export const WEAK_MATCH_DISTANCE = 0.3;

export function hasNoStrongMatch(matches: Doc[], mode: string, evaluate: boolean) {
  if (mode !== "semantic" || evaluate || !matches.length) return false;
  const distances = matches.map((d) => {
    const retrieval = (d as { retrieval?: { score?: number | null; score_kind?: string } }).retrieval;
    return retrieval?.score_kind === "_distance" && typeof retrieval.score === "number" ? retrieval.score : undefined;
  });
  if (distances.some((value) => value === undefined)) return false;
  return Math.min(...(distances as number[])) >= WEAK_MATCH_DISTANCE;
}
