import type { Doc, SearchAnswer } from "../../shared/api/client";
import { tNow as t } from "../../shared/words";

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
    title: t("searchPresentation.answerCheckingUnavailable"),
    body: t("searchPresentation.answerCheckingUnavailableBody"),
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
      title: t("searchPresentation.noMatchingFiles"),
      body: t("searchPresentation.tryDifferentWords"),
    };
  if (unavailable) return unavailableAnswerMessage();
  if (answer.status === "not_found")
    return {
      title: t("searchPresentation.notFound"),
      body: t("searchPresentation.notFoundBody"),
    };
  return {
    title: t("searchPresentation.noMatchingFiles"),
    body: t("searchPresentation.tryDifferentWords"),
  };
}

/** A plain hint for how sure the local check is. The score is a raw model score, so it is never shown as a percentage. */
export function answerSureness(score?: number) {
  if (typeof score !== "number" || !Number.isFinite(score)) return "";
  if (score >= 6) return t("searchPresentation.verySure");
  if (score >= 4.5) return t("searchPresentation.fairlySure");
  return t("searchPresentation.closeCall");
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
