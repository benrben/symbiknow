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

test("simple layout: Library and Organization in the bar, the rest under More", () => {
  const full = view.nav({}, "library", false);
  assert.match(full, /Focus/);
  assert.match(full, /Transfers/);
  assert.doesNotMatch(full, /More/);
  const simple = view.nav({}, "library", true);
  assert.match(simple, /Library/);
  assert.match(simple, /Organization/);
  assert.match(simple, /More/);
  for (const hidden of ["Focus", "What changed", "Freshness", "Transfers"]) assert.doesNotMatch(simple, new RegExp(hidden));
  // On a screen that lives under More, the trigger says which one.
  assert.match(view.nav({}, "focus", true), /<span>Focus<\/span>/);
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
