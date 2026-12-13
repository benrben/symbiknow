/** The screens of the brain. "reader" is not one: a file opens beside whichever screen is showing. */
export type BrainView = "library" | "search" | "organization" | "transfers";
export const BRAIN_VIEWS: readonly BrainView[] = ["library", "search", "organization", "transfers"];
