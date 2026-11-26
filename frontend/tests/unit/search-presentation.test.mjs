import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(
  new URL("../../src/features/search/presentation.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ES2022,
  },
});
const { answerSureness, emptySearchMessage, reconcileSearchMatches, sortSearchMatches, unavailableAnswerMessage } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("date sorting uses instants and keeps unknown dates last in either direction", () => {
  const docs = [
    { document_id: "unknown", filename: "A", created_at: "" },
    { document_id: "later", filename: "B", created_at: "2026-10-18T08:00:00Z" },
    { document_id: "earlier", filename: "C", created_at: "2026-10-18T09:00:00+02:00" },
    { document_id: "invalid", filename: "D", created_at: "not a date" },
  ];
  const ids = (rows) => rows.map((d) => d.document_id);
  assert.deepEqual(ids(sortSearchMatches(docs, "date", false)), ["earlier", "later", "unknown", "invalid"]);
  assert.deepEqual(ids(sortSearchMatches(docs, "date", true)), ["later", "earlier", "unknown", "invalid"]);
  assert.equal(sortSearchMatches(docs, "relevance", false), docs);
  assert.deepEqual(ids(docs), ["unknown", "later", "earlier", "invalid"]);
});

test("an Ask that finds nothing says so plainly and still points to the related files", () => {
  const message = emptySearchMessage({ status: "not_found" }, true, false);
  assert.equal(message.title, "Not found in your files");
  assert.match(message.body, /No file in this scope states it/);
});
test("unavailable, not found and a plain search stay distinct", () => {
  assert.equal(
    emptySearchMessage({ status: "unavailable" }, true, true).title,
    "Answer checking unavailable",
  );
  assert.equal(
    emptySearchMessage({ status: "not_found" }, true, false).title,
    "Not found in your files",
  );
  assert.equal(
    emptySearchMessage({ status: "not_requested" }, false, false).title,
    "No matching files",
  );
});
test("unavailable answer checking does not say the answer is missing", () => {
  const message = unavailableAnswerMessage();
  assert.equal(message.title, "Answer checking unavailable");
  assert.match(message.body, /does not mean the answer is missing/);
  assert.match(message.body, /browse related files/);
  assert.doesNotMatch(message.body, /billing|retry|provider/i);
});
test("the score becomes a plain hint, never a percentage", () => {
  assert.equal(answerSureness(7.2), "Very sure");
  assert.equal(answerSureness(5), "Fairly sure");
  assert.match(answerSureness(3.1), /Close call/);
  assert.equal(answerSureness(undefined), "");
  assert.equal(answerSureness(Number.NaN), "");
  for (const score of [-2, 0, 3, 5, 9]) assert.doesNotMatch(answerSureness(score), /%|\d/);
});

const match = {
  document_id: "answer",
  version: "v2",
  folder: "Project",
  groups: ["Search"],
  answer_check: { status: "answers", score: 5, evidence_id: "answer:v2:1" },
};
test("a partial or Recent browse list cannot remove a server search result", () => {
  assert.deepEqual(reconcileSearchMatches([match], [], true), [match]);
  assert.deepEqual(
    reconcileSearchMatches([match], [{ document_id: "other" }], true),
    [match],
  );
});
test("known version, status and scope changes still hide stale evidence", () => {
  for (const changes of [
    { version: "v3" },
    { status: "pending" },
    { folder: "Other" },
    { groups: [] },
  ]) {
    assert.deepEqual(
      reconcileSearchMatches(
        [match],
        [{ ...match, ...changes }],
        true,
        "Project",
        "Search",
      ),
      [],
    );
  }
  assert.deepEqual(
    reconcileSearchMatches([match], [{ ...match, version: "v3" }], false),
    [match],
  );
});
