import { test } from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./support/bundle.mjs";
const { emptySearchMessage, reconcileSearchMatches, sortSearchMatches } = await loadModule(
  "../../../src/features/search/presentation.ts",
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

test("a search that finds nothing says so plainly", () => {
  const message = emptySearchMessage();
  assert.equal(message.title, "No matching files");
  assert.match(message.body, /different words/);
});

const match = {
  document_id: "answer",
  version: "v2",
  folder: "Project",
  groups: ["Search"],
  status: "indexed",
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
test("an unfiled search drops hits that sit in a folder, even when the browse list does not hold them", () => {
  assert.deepEqual(reconcileSearchMatches([match], [], true, ""), []);
  assert.deepEqual(reconcileSearchMatches([{ ...match, folder: "" }], [], true, ""), [{ ...match, folder: "" }]);
});
