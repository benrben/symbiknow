// Fails when the built brain-ui bundle (JS and CSS) carries a name that must not be visible.
// It reads every string literal of the JS and every string/content value of the CSS, so a label, a tooltip,
// an aria-label, an icon title or an error message cannot slip through.
import { readFileSync, existsSync } from "node:fs";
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
if (problems.length) {
  console.error("check-brain-bundle: FAILED\n  " + [...new Set(problems)].join("\n  "));
  process.exit(1);
}
console.log(`check-brain-bundle: ok (${files.map((f) => path.basename(f)).join(", ")} carry none of ${FORBIDDEN.map((f) => f.word).join(", ")} in any string)`);
