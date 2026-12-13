import type { Plugin } from "vite";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import scope from "./postcss-scope.mjs";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = (p: string) => path.join(here, "src", p);

/** Where the embeddable build differs from the original app: the same modules, a different runtime, icon set and theme source. */
const swaps: Record<string, string> = {
  [src("shared/runtime.ts")]: src("brain/runtime.ts"),
  [src("shared/components/KnowledgeIcons.tsx")]: src("brain/icons.tsx"),
  [src("features/appearance/preferences.ts")]: src("brain/appearance.ts"),
};
export function swapModules(): Plugin {
  return {
    name: "brain-swap-modules",
    enforce: "pre",
    async resolveId(id, importer, options) {
      if (!importer || !id.startsWith(".")) return null;
      const resolved = await this.resolve(id, importer, { ...options, skipSelf: true });
      return resolved && swaps[resolved.id] ? swaps[resolved.id] : null;
    },
  };
}

function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}
/** Class names only the left-out screens use: their rules are not shipped. */
export function leftOutClasses() {
  const classes = (files: string[]) => {
    const found = new Set<string>();
    for (const file of files)
      for (const m of readFileSync(file, "utf8").matchAll(/["'`]([A-Za-z][\w -]*)["'`]/g))
        for (const c of m[1].split(/\s+/)) if (/^[a-z][a-z0-9-]*$/.test(c)) found.add(c);
    return found;
  };
  const out = [
    ...walk(src("features/assistant")), ...walk(src("features/connections")), ...walk(src("features/appearance")),
    src("features/library/components/LibraryCanvas.tsx"), src("features/library/components/FolderOverview.tsx"),
    src("features/library/components/OriginalInventory.tsx"),
    src("shared/components/KnowledgeIcons.tsx"), src("app/App.tsx"),
  ];
  const kept = [
    ...walk(src("brain")), ...walk(src("features/brain")), ...walk(src("features/organization")),
    ...walk(src("features/reader")), ...walk(src("features/search")), ...walk(src("features/transfers")),
    ...walk(src("shared")).filter((f) => !f.endsWith("KnowledgeIcons.tsx")),
    ...["Sidebar", "FileList", "ContentCard", "ConnectedWorkspace", "DeleteDialog"].map((n) => src(`features/library/components/${n}.tsx`)),
  ];
  const keep = classes(kept);
  return new Set([...classes(out)].filter((c) => !keep.has(c)));
}


/** The postcss plugin that scopes the sheets to .brain-root, configured for this project. */
export const brainScope = () => scope({ dropClasses: leftOutClasses(), dropPattern: /^(react-flow|xy-flow)/, include: (file) => file.startsWith(src("")) });
export { here as frontendRoot, src };
