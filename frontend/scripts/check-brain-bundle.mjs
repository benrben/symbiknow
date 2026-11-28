// Fails when the built brain-ui bundle (JS and CSS) carries a name that must not be visible.
// It reads every string literal of the JS and every string/content value of the CSS, so a label, a tooltip,
// an aria-label, an icon title or an error message cannot slip through.
import { readFileSync, existsSync } from "node:fs";
import postcss from "postcss";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "brain-dist", "dist");
const FORBIDDEN = [
  { word: "Symbiknow", test: /symbiknow/i },
  { word: "Jev", test: /(^|[^A-Za-z])jev([^a-z]|$)/i },
  { word: "Pointer", test: /(^|[^A-Za-z])Pointer([^A-Za-z]|$)/ },
  { word: "Eyes", test: /(^|[^A-Za-z])Eyes([^A-Za-z]|$)/ },
];

function jsStrings(code) {
  const out = [];
  // Quoted strings and template-literal text (the minified bundle has no comments worth the trouble of skipping).
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(code))) out.push(m[1] ?? m[2] ?? m[3] ?? "");
  return out;
}
const files = ["index.js", "style.css"].map((f) => path.join(dist, f));
const missing = files.filter((f) => !existsSync(f));
if (missing.length) { console.error("check-brain-bundle: missing", missing.join(", ")); process.exit(2); }

const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const strings = file.endsWith(".js") ? jsStrings(text) : [...text.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1] ?? m[2]);
  for (const s of strings)
    for (const { word, test } of FORBIDDEN)
      if (test.test(s)) problems.push(`${path.basename(file)}: "${word}" in ${JSON.stringify(s.length > 90 ? s.slice(0, 90) + "…" : s)}`);
  if (file.endsWith(".css")) {
    // Selectors and custom property names would also show in a host's inspector; keep them clean too.
    for (const { word, test } of FORBIDDEN) if (test.test(text)) problems.push(`style.css: "${word}" outside strings`);
  }
}
// Nothing in the sheet may reach the host page: every selector sits under .brain-root, every keyframe is renamed.
postcss.parse(readFileSync(files[1], "utf8")).walk((node) => {
  if (node.type === "rule" && !(node.parent?.type === "atrule" && /keyframes$/.test(node.parent.name)))
    for (const sel of node.selectors)
      if (!/^(:where\(html(:not\(\.dark\)|\.dark)\) )?\.brain-root/.test(sel)) problems.push(`style.css: selector outside .brain-root: ${sel.slice(0, 80)}`);
  if (node.type === "atrule" && /keyframes$/.test(node.name) && !node.params.startsWith("brain-")) problems.push(`style.css: keyframes not renamed: ${node.params}`);
  if (node.type === "atrule" && ["layer", "import", "font-face", "property"].includes(node.name)) problems.push(`style.css: @${node.name} would act outside the root`);
});
if (problems.length) {
  console.error("check-brain-bundle: FAILED\n  " + [...new Set(problems)].join("\n  "));
  process.exit(1);
}
console.log(`check-brain-bundle: ok, and every selector sits under .brain-root (${files.map((f) => path.basename(f)).join(", ")} carry none of ${FORBIDDEN.map((f) => f.word).join(", ")} in any string)`);
