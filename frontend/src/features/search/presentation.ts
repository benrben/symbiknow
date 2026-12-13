import type { Doc } from "../../shared/api/client";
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
    // The brain cannot search "unfiled" only, so a hit with a folder is dropped here.
    if (!current) return folder === "" && match.folder ? [] : [match];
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

export function emptySearchMessage() {
  return {
    title: t("searchPresentation.noMatchingFiles"),
    body: t("searchPresentation.tryDifferentWords"),
  };
}
