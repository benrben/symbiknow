import type { Doc } from "../../shared/api/client";

/** One heading of the simple home and the notes under it. */
export type NoteGroup = { key: string; docs: Doc[] };

/**
 * Recent notes grouped under one heading each. The headings come in the order of their newest note, and the notes keep
 * the order they came in (the library lists the newest first). `groupOf` maps a note's folder to its heading's key.
 */
export function groupNotes(docs: readonly Doc[], groupOf: (folder: string) => string = (folder) => folder): NoteGroup[] {
  const groups = new Map<string, Doc[]>();
  for (const doc of docs) {
    let key: string;
    try {
      key = groupOf(doc.folder || "") ?? "";
    } catch {
      key = doc.folder || "";
    }
    groups.set(key, [...(groups.get(key) ?? []), doc]);
  }
  return [...groups].map(([key, list]) => ({ key, docs: list }));
}
