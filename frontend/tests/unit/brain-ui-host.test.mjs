import { test } from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./support/bundle.mjs";

const view = await loadModule("../../../src/features/brain/hostView.entry.tsx");

const FOLDERS = {
  "Organizations / solo / Factories / poems": 2,
  "Organizations / solo / Factories / poems / jobs": 1,
};
const PATH = "Organizations / solo / Factories / poems";
const host = {
  // The folder list opens collapsed, so its first row is the top folder: that one gets a label too.
  pathLabels: (f) => (f === "Organizations" ? "Anything" : f.replace(/^Organizations \/ solo/, "Anything")),
};

test("pathLabels: without a host every path prints as it is stored", () => {
  assert.equal(view.labelFor({}, PATH), PATH);
  assert.equal(view.nameFor({}, PATH), "poems");
  assert.equal(view.labelFor({}, ""), "");
  const out = view.sidebar({}, FOLDERS);
  assert.match(out, /<span>Organizations<\/span>/);
  assert.doesNotMatch(out, /Anything/);
  assert.match(view.organization({}, FOLDERS), /Organizations \/ solo \/ Factories \/ poems|title="Organizations \/ solo \/ Factories \/ poems"/);
});

test("pathLabels: a host's label replaces the stored path and a broken one falls back", () => {
  assert.equal(view.labelFor(host, PATH), "Anything / Factories / poems");
  assert.equal(view.nameFor(host, PATH), "poems");
  assert.equal(view.labelFor({ pathLabels: () => { throw new Error("x"); } }, PATH), PATH);
  assert.equal(view.labelFor({ pathLabels: () => "" }, PATH), PATH);
});

test("pathLabels: the folder list, its menus and the folders table print the label, never the stored path", () => {
  const side = view.sidebar(host, FOLDERS);
  assert.match(side, /<span>Anything<\/span>/);
  assert.match(side, /Folder actions for Anything/);
  assert.match(side, /title="Anything"/);
  assert.doesNotMatch(side, /Organizations/);
  const table = view.organization(host, FOLDERS);
  assert.match(table, /title="Anything \/ Factories \/ poems"/);
  assert.match(table, /Rename Anything \/ Factories \/ poems|Anything \/ Factories \/ poems/);
  assert.doesNotMatch(table, /solo/);
  assert.doesNotMatch(table, /Organizations \//);
});

test("the screens are the four the brain's server can serve", () => {
  assert.deepEqual([...view.BRAIN_VIEWS], ["library", "search", "organization", "transfers"]);
});

test("simple layout: Library and Organization in the bar, the rest under More", () => {
  const full = view.nav({}, "library", false);
  for (const shown of ["Library", "Search", "Organization", "Transfers"]) assert.match(full, new RegExp(shown));
  for (const gone of ["Focus", "What changed", "Freshness"]) assert.doesNotMatch(full, new RegExp(gone));
  assert.doesNotMatch(full, /More/);
  const simple = view.nav({}, "library", true);
  assert.match(simple, /Library/);
  assert.match(simple, /Organization/);
  assert.match(simple, /More/);
  assert.doesNotMatch(simple, /Transfers/);
  // On a screen that lives under More, the trigger says which one.
  assert.match(view.nav({}, "transfers", true), /<span>Transfers<\/span>/);
});

test("recent notes: grouped by place, newest place first, each heading through pathLabels", () => {
  const doc = (n, folder, at) => ({ document_id: n, version: "v1", filename: n + ".md", mime_type: "text/markdown", folder, created_at: at });
  const docs = [
    doc("a", PATH, "2026-12-05T10:00:00Z"),
    doc("b", "Organizations / solo / Factories / essays", "2026-12-04T10:00:00Z"),
    doc("c", PATH + " / jobs", "2026-12-03T10:00:00Z"),
  ];
  assert.deepEqual(view.groupNotes(docs).map((g) => [g.key, g.docs.length]), [
    [PATH, 1],
    ["Organizations / solo / Factories / essays", 1],
    [PATH + " / jobs", 1],
  ]);
  const byFactory = (f) => f.split(" / ").slice(0, 4).join(" / ");
  assert.deepEqual(view.groupNotes(docs, byFactory).map((g) => [g.key, g.docs.map((d) => d.document_id)]), [
    [PATH, ["a", "c"]],
    ["Organizations / solo / Factories / essays", ["b"]],
  ]);
  const out = view.recent({ ...host, noteGroup: byFactory }, docs);
  assert.match(out, /Anything \/ Factories \/ poems/);
  assert.match(out, /2 notes/);
  assert.doesNotMatch(out, /Organizations/);
  assert.deepEqual(view.groupNotes(docs, () => { throw new Error("x"); }).length, 3);
});

test("rules: lines of a rules file, with the date, who wrote it and no marker", () => {
  const text = [
    "# Rules for poems",
    "",
    "- 2026-11-28: The last line of every poem is a question. <!-- brain: by=person; job=6f1c -->",
    "- Keep it short.",
    "not a bullet",
    "- 2026-12-01:    ",
  ].join("\n");
  assert.deepEqual(view.parseRuleLines(text), [
    { text: "The last line of every poem is a question.", date: "2026-11-28", by: "person", job: "6f1c" },
    { text: "Keep it short.", date: "", by: "", job: "" },
  ]);
  assert.deepEqual(view.parseRuleLines(""), []);
});

test("rules: each line gets the host's actions and the hint shows only when there is an action", () => {
  const doc = { document_id: "d1", version: "v2", filename: "preferences.md", mime_type: "text/markdown", folder: PATH };
  const text = "- 2026-11-28: Always rhyme. <!-- brain: by=person -->";
  const none = view.rules({}, doc, text);
  assert.equal(none, "");
  const withAction = view.rules({ ruleActions: [{ label: "Make it a Check", onSelect() {} }] }, doc, text);
  assert.match(withAction, /Always rhyme\./);
  assert.match(withAction, /Actions for this rule/);
  assert.match(withAction, /A rule is a strong hint, not a lock\. Make it a Check to be sure\./);
  assert.doesNotMatch(withAction, /brain:/);
});

test("breadcrumbs: without pathLabels every level is a crumb, even when two levels share a name", () => {
  const names = (host, path) => view.breadcrumbsFor(host, path).map((c) => c.name);
  assert.deepEqual(names({}, "Projects / Notes / Notes / 2026"), ["Projects", "Notes", "Notes", "2026"]);
  assert.deepEqual(names({}, "A / A"), ["A", "A"]);
  assert.deepEqual(names({}, ""), []);
  // A host that labels other paths does not merge levels whose full labels differ.
  const labelled = { pathLabels: (f) => f.replace("Projects", "Work") };
  assert.deepEqual(names(labelled, "Projects / Notes / Notes / 2026"), ["Work", "Notes", "Notes", "2026"]);
  assert.deepEqual(names(labelled, "A / A"), ["A", "A"]);
});

test("breadcrumbs: with pathLabels, levels whose full labels are equal become one crumb, the deepest", () => {
  const crumbs = view.breadcrumbsFor(host, PATH);
  assert.deepEqual(crumbs.map((c) => c.name), ["Anything", "Factories", "poems"]);
  assert.equal(crumbs[0].path, "Organizations / solo");
});

test("pathLabels: a label that ends in a separator keeps the stored last part", () => {
  assert.equal(view.nameFor({ pathLabels: () => "Anything / " }, "A / B"), "B");
  assert.equal(view.nameFor({ pathLabels: (f) => f.toUpperCase() }, "a / b"), "B");
});

test("rules: only '-' bullets count, like the Factory's own parsers", () => {
  assert.deepEqual(view.parseRuleLines("* 2026-11-28: star bullet\n- 2026-11-28: dash bullet"), [
    { text: "dash bullet", date: "2026-11-28", by: "", job: "" },
  ]);
});

test("rules: a forged or empty writer is dropped, never shown", () => {
  const line = (by) => `- Keep it short. <!-- brain: by=${by}; job=j1 -->`;
  assert.equal(view.parseRuleLines(line("<img src=x>"))[0].by, "");
  assert.equal(view.parseRuleLines(line("a>b"))[0].by, "");
  assert.equal(view.parseRuleLines(line("unknown"))[0].by, "");
  assert.equal(view.parseRuleLines(line("person"))[0].by, "person");
  const doc = { document_id: "d1", version: "v1", filename: "preferences.md", mime_type: "text/markdown", folder: PATH };
  const out = view.rules({ ruleActions: [{ label: "Make it a Check", onSelect() {} }] }, doc, line("unknown"));
  assert.doesNotMatch(out, /Written by/);
});
