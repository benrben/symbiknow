// Builds the embeddable package into frontend/brain-dist/ (ready for `npm pack`), then checks it.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "brain-dist");
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: "inherit" });

run("npx", ["vite", "build", "-c", "vite.brain.config.ts"]);
run("npx", ["tsc", "-p", "tsconfig.brain.json"]);
mkdirSync(path.join(out, "dist"), { recursive: true });
// Vite emits index.js and style.css at the out dir root; the package keeps them under dist/.
for (const name of ["index.js", "style.css"]) cpSync(path.join(out, name), path.join(out, "dist", name));
rmSync(path.join(out, "index.js"));
rmSync(path.join(out, "style.css"));
cpSync(path.join(out, "types"), path.join(out, "dist", "types"), { recursive: true });
rmSync(path.join(out, "types"), { recursive: true });
cpSync(path.join(root, "brain-package/fa-tokens.css"), path.join(out, "dist", "fa-tokens.css"));
cpSync(path.join(root, "brain-package/package.json"), path.join(out, "package.json"));
if (existsSync(path.join(root, "brain-package/README.md"))) cpSync(path.join(root, "brain-package/README.md"), path.join(out, "README.md"));
writeFileSync(path.join(out, ".npmignore"), "");
run("node", ["scripts/check-brain-bundle.mjs"]);
run("node", ["scripts/check-brain-actions.mjs"]);
run("node", ["scripts/brain/audit-css.mjs", "--strict"]);
console.log("brain-ui is ready in", out);
