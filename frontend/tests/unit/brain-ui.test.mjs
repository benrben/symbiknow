import { test } from "node:test";
import assert from "node:assert/strict";
import postcss from "postcss";
import { loadModule } from "./support/bundle.mjs";
import scope from "../../scripts/brain/postcss-scope.mjs";

const words = await loadModule("../../../src/shared/words.ts");
const written = await loadModule("../../../src/features/brain/writtenByView.entry.tsx");
const packageWords = await loadModule("../../../src/brain/words.ts");
const runtimeModule = await loadModule("../../../src/shared/runtime.ts");

test("words: slots and plural forms", () => {
  const { formatText } = words;
  assert.equal(formatText("Open {name}", { name: "a.md" }), "Open a.md");
  assert.equal(formatText("{count, plural, one {# file} other {# files}}", { count: 1 }), "1 file");
  assert.equal(formatText("{count, plural, one {# file} other {# files}}", { count: 3 }), "3 files");
  assert.equal(formatText("{count, plural, =0 {none} one {# file} other {# files}}", { count: 0 }), "none");
  // A language with a dual form (Hebrew) can use it.
  assert.equal(formatText("{n, plural, one {a} two {b} other {c}}", { n: 2 }, "he"), "b");
  assert.equal(formatText("{missing}", {}), "{missing}");
});

test("words: the defaults never show the names a host must not see", () => {
  for (const [key, text] of Object.entries(words.defaultWords))
    assert.doesNotMatch(key + " " + text, /symbiknow|\bjev\b|\bPointer\b|\bEyes\b/i, key);
  assert.ok(Object.keys(words.defaultWords).length > 600);
});

test("words: a host's words win, the rest stay English", async () => {
  const { tNow, WordsProvider, defaultWords } = words;
  assert.equal(tNow("nav.library"), defaultWords["nav.library"]);
  assert.equal(typeof WordsProvider, "function");
});

test("written_by: a Factory, a job, an agent or a person; nothing when absent", () => {
  const { render } = written;
  assert.equal(render(undefined), "");
  assert.equal(render({ written_by: {} }), "");
  assert.match(render({ written_by: { factory: "Acme", job: "j-12" } }), /Factory: <\/span>Acme/);
  assert.match(render({ written_by: { factory: "Acme", job: "j-12" } }), /Job: <\/span>j-12/);
  assert.match(render({ written_by: { agent: "scout" } }), /Agent: <\/span>scout/);
  assert.match(render({ written_by: { person: true } }), /Person: <\/span>A person/);
  assert.match(render({ written_by: { actor: "person" } }), /A person/);
  assert.match(render({ written_by: { key: "k-1" } }), /k-1/);
});

test("runtime: requests are built from the configured base", () => {
  const { runtime, apiUrl, rebaseServerUrl } = runtimeModule;
  assert.equal(apiUrl("library?x=1"), "/api/library?x=1");
  runtime.apiBase = "/brain-api";
  assert.equal(apiUrl("download?id=1"), "/brain-api/download?id=1");
  assert.equal(rebaseServerUrl("/api/export?token=t"), "/brain-api/export?token=t");
  assert.equal(rebaseServerUrl("https://elsewhere/x"), "https://elsewhere/x");
});

async function scoped(input, options) {
  const out = await postcss([scope(options)]).process(input, { from: "/x/src/a.css" });
  return out.css.replace(/\s+/g, " ").replace(/, /g, ",").trim();
}

test("scope: every rule lives under the root; :root, html, body and * stay inside it", async () => {
  assert.equal(await scoped(":root{--a:1} html,body{margin:0} *{box-sizing:border-box} .a .b{x:y}"),
    ".brain-root{--a:1} .brain-root{margin:0} .brain-root,.brain-root *{box-sizing:border-box} .brain-root .a .b{x:y}");
});
test("scope: the original app's theme switch becomes the host's .dark class", async () => {
  const css = await scoped(':root{--a:dark} :root[data-theme="light"]{--a:light} :root:not([data-theme="light"]) body{font-weight:350}');
  assert.match(css, /^\.brain-root\{--a:dark\}/);
  assert.match(css, /:where\(html:not\(\.dark\)\) \.brain-root\{--a:light\}/);
  assert.match(css, /:where\(html\.dark\) \.brain-root\{font-weight:350\}/);
});
test("scope: media rules are scoped, keyframes are renamed, left-out screens are dropped", async () => {
  const css = await scoped("@media (max-width:760px){.a{x:y}} @keyframes spin{to{x:y}} .s{animation:spin 1s} .assistant-panel{x:y} .keep{x:y}", { dropClasses: new Set(["assistant-panel"]) });
  assert.match(css, /@media \(max-width:760px\)\{\.brain-root \.a\{x:y\}\}/);
  assert.match(css, /@keyframes brain-spin/);
  assert.match(css, /animation:brain-spin 1s/);
  assert.doesNotMatch(css, /assistant-panel/);
  assert.match(css, /\.brain-root \.keep/);
});
test("scope: a rule that already names the root is left alone, other files are not touched", async () => {
  assert.equal(await scoped(".brain-root.brain-root{--a:1}"), ".brain-root.brain-root{--a:1}");
  const out = await postcss([scope({ include: (f) => f.includes("/src/") })]).process("body{margin:0}", { from: "/other/demo.css" });
  assert.equal(out.css, "body{margin:0}");
});

test("package words never mention connections on a screen it ships", () => {
  const { defaultWords } = packageWords;
  const hidden = /^(documentInspector\.(.*onnection.*|whyLinked)|connectedWorkspace\.openTheConnectionsMapAround|shell\.connectionLost)$/;
  for (const [key, text] of Object.entries(defaultWords))
    if (/connection/i.test(text) && !hidden.test(key)) assert.fail(`${key}: ${text}`);
  assert.match(defaultWords["searchBar.findAnIdeaAFile"], /idea or a file/);
});
