/** A file named by id (and the saved version, when known). */
export type DocRef = { document_id: string; version?: string };
/** The screens of the brain. "reader" is not one: a file opens beside whichever screen is showing. */
export type BrainView = "library" | "search" | "focus" | "changes" | "freshness" | "organization" | "transfers";
export const BRAIN_VIEWS: readonly BrainView[] = ["library", "search", "focus", "changes", "freshness", "organization", "transfers"];
