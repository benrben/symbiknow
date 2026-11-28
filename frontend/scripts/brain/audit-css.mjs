// Lists hard-coded colours, fonts, radii and shadows in the built brain stylesheet (token definitions excluded).
// Spacing is reported as a count: lengths in padding/margin/gap that do not come from a variable.
// usage: node scripts/brain/audit-css.mjs [--strict]   (--strict exits 1 when a colour, font, radius or shadow literal is found)
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const css = readFileSync(path.join(root, "brain-dist", "dist", "style.css"), "utf8");
const NAMED = /\b(white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|silver|navy|teal|maroon|olive|lime|aqua|fuchsia|brown|gold)\b/i;
const COLOR_FN = /#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/i;
const found = { color: [], font: [], radius: [], shadow: [] };
let spacing = 0;
const strip = (v) => v.replace(/var\([^)]*\)/g, "");
postcss.parse(css).walkDecls((d) => {
  if (d.prop.startsWith("--")) return;
  const v = d.value, bare = strip(v);
  const where = `${d.parent.selector?.slice(0, 70) ?? "?"} { ${d.prop}: ${v.slice(0, 70)} }`;
  if (/^(color|background(-color)?|border(-\w+)?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration-color|scrollbar-color|box-shadow|text-shadow)$/.test(d.prop) || d.prop === "background")
    if (COLOR_FN.test(bare) || NAMED.test(bare.replace(/color-mix\([^)]*\)/g, ""))) found.color.push(where);
  if (/^font(-family)?$/.test(d.prop) && /["']|sans-serif|monospace|serif|system-ui|Arial|Helvetica/.test(bare)) found.font.push(where);
  if (/radius$/.test(d.prop) && /\d/.test(bare) && !/^\s*0(px)?\s*$/.test(bare) && !/%/.test(bare)) found.radius.push(where);
  if (d.prop === "box-shadow" && /\d+(px|rem)/.test(bare)) found.shadow.push(where);
  if (/^(padding|margin|gap|row-gap|column-gap)(-\w+)*$/.test(d.prop) && /\d+(px|rem|em)/.test(bare)) spacing++;
});
for (const [kind, list] of Object.entries(found)) {
  console.log(`${kind}: ${list.length}`);
  for (const line of [...new Set(list)].slice(0, 40)) console.log("   " + line);
}
console.log(`spacing declarations with a literal length: ${spacing}`);
if (process.argv.includes("--strict") && Object.values(found).some((l) => l.length)) process.exit(1);
