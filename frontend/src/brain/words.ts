import { defaultWords as base, type BrainWords } from "../shared/words";

/** Where the package's words differ from the original app's: nothing here mentions connections, which the package leaves out. */
const overrides: Partial<BrainWords> = {
  "searchBar.findAnIdeaAFile": "Find an idea or a file…",
  "brainShell.importDocumentsToKeepTheir": "Import documents to keep their originals and versions.",
  "organizationHistory.organizationAndConnectionHistory": "Organization history",
  "originalInventory.projectIsOwnershipFolderIs": "Project is ownership. Folder is placement. Topics describe subjects. These are separate choices.",
};
export const packageWords = overrides;
/** The package's complete English words. */
export const defaultWords = { ...base, ...overrides } as BrainWords;
