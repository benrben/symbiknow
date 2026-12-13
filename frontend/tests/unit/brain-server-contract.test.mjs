import { test } from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./support/bundle.mjs";

// What the Rust brain's /api accepts: these tests pin the requests the screens send to it.
const client = await loadModule("../../../src/shared/api/client.ts");
const request = await loadModule("../../../src/features/search/request.ts");
const { api, invalidateResponses, uploadFile, relocateFolder, unfileFolder, moveDocuments, documentsUnder } = client;
const reply = (value) => ({ ok: true, json: async () => value });

function fakeBrain(documents, { failOn } = {}) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({ url, method: options.method || "GET", body });
    if (url.includes("/organization-correction")) {
      if (failOn && body.document_id === failOn) return { ok: false, json: async () => ({ error: "Forbidden" }) };
      const doc = documents.find((d) => d.document_id === body.document_id);
      doc.folder = body.folder;
      return reply(doc);
    }
    if (url.includes("/library")) {
      const folder = new URL(url, "http://x").searchParams.get("folder");
      const inside = folder ? documents.filter((d) => d.folder === folder || d.folder.startsWith(folder + " / ")) : documents;
      return reply({ documents: inside, total: inside.length, has_more: false, next_cursor: null, folders: {}, groups: [] });
    }
    return reply({});
  };
  return calls;
}

test("search: the request carries exactly the options the brain's search action reads", () => {
  assert.deepEqual(request.searchBody(request.plainRequest("cache"), {}), {
    query: "cache", regex: false, case_insensitive: true, word_regexp: false, context_lines: 2, limit: 100,
  });
  const scoped = request.searchBody({ query: "a|b", regex: true, caseInsensitive: false, wholeWord: true }, { folder: "A / B", group: "g" });
  assert.deepEqual(scoped, { query: "a|b", regex: true, case_insensitive: false, word_regexp: true, context_lines: 2, limit: 100, folder: "A / B", group: "g" });
  // An empty folder means "unfiled" on screen but "everywhere" to the brain: it is never sent.
  assert.equal("folder" in request.searchBody(request.plainRequest("x"), { folder: "" }), false);
});

test("search: matches are marked in English and Hebrew, whole words by letters, not by ASCII", () => {
  const mark = (req, text) => text.replace(request.highlightPattern(req), (m) => `[${m}]`);
  assert.equal(mark(request.plainRequest("cache"), "A Cache is not a cachet"), "A [Cache] is not a [cache]t");
  assert.equal(mark(request.plainRequest("שלום"), "אמר שלום לכולם"), "אמר [שלום] לכולם");
  assert.equal(mark({ ...request.plainRequest("שלום"), wholeWord: true }, "שלום ושלומי שלום"), "[שלום] ושלומי [שלום]");
  assert.equal(mark({ query: "a.c", regex: false, caseInsensitive: true, wholeWord: false }, "abc a.c"), "abc [a.c]");
  assert.equal(mark({ query: "a.c", regex: true, caseInsensitive: true, wholeWord: false }, "abc a.c"), "[abc] [a.c]");
  assert.equal(request.highlightPattern({ query: "(", regex: true, caseInsensitive: true, wholeWord: false }), undefined);
});

test("upload: one request with the file's bytes in base64, no chunks, no hashing", async () => {
  invalidateResponses("upload");
  const calls = fakeBrain([]);
  const file = new File(["שלום world"], "hello.txt", { type: "text/plain" });
  const progress = [];
  await uploadFile(file, (n) => progress.push(n), { folder: "Notes" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "POST");
  assert.match(calls[0].url, /\/upload$/);
  const { content_base64, ...rest } = calls[0].body;
  assert.deepEqual(rest, { filename: "hello.txt", mime_type: "text/plain", folder: "Notes" });
  assert.equal(Buffer.from(content_base64, "base64").toString("utf8"), "שלום world");
  assert.deepEqual(progress, [0, 100]);
});

test("upload: a new version names the document and the version it replaces", async () => {
  invalidateResponses("upload-version");
  const calls = fakeBrain([]);
  await uploadFile(new File(["x"], "a.txt"), () => {}, { id: "doc-1", expected: "v2" });
  assert.equal(calls[0].body.document_id, "doc-1");
  assert.equal(calls[0].body.expected_version, "v2");
});

test("folders: renaming moves every file under it and keeps each file's own sub-path", async () => {
  invalidateResponses("rename");
  const docs = [
    { document_id: "1", folder: "A / B" },
    { document_id: "2", folder: "A / B / c" },
    { document_id: "3", folder: "A / B / c / d" },
    { document_id: "4", folder: "A / Bc" },
    { document_id: "5", folder: "Z" },
  ];
  const calls = fakeBrain(docs);
  assert.deepEqual(await relocateFolder("A / B", "A / X"), { from: "A / B", to: "A / X", moved: 3 });
  const moves = calls.filter((c) => c.url.includes("organization-correction")).map((c) => [c.body.document_id, c.body.folder]);
  assert.deepEqual(moves, [["1", "A / X"], ["2", "A / X / c"], ["3", "A / X / c / d"]]);
  assert.equal(docs[3].folder, "A / Bc");
  assert.equal(docs[4].folder, "Z");
  // The brain takes one file per call and nothing else: no rename-folder, move-folder or move-documents call.
  for (const c of calls) assert.match(c.url, /\/(library|organization-correction)(\?|$)/);
});

test("folders: removing a folder unfiles its files and never calls delete-folder (the brain's delete-folder deletes the files)", async () => {
  invalidateResponses("unfile");
  const docs = [{ document_id: "1", folder: "A" }, { document_id: "2", folder: "A / b" }, { document_id: "3", folder: "AB" }];
  const calls = fakeBrain(docs);
  assert.equal(await unfileFolder("A"), 2);
  assert.deepEqual(docs.map((d) => d.folder), ["", "", "AB"]);
  for (const c of calls) assert.doesNotMatch(c.url, /delete-folder/);
});

test("folders: a folder cannot move into itself or onto its own path", async () => {
  invalidateResponses("into-itself");
  fakeBrain([{ document_id: "1", folder: "A" }]);
  await assert.rejects(relocateFolder("A", "A / B"), /cannot go into itself/);
  await assert.rejects(relocateFolder("A", "A"), /cannot go into itself/);
  await assert.rejects(relocateFolder("A", ""), /cannot go into itself/);
});

test("folders: a failure in the middle says how far it got", async () => {
  invalidateResponses("partial");
  const docs = [{ document_id: "1", folder: "A" }, { document_id: "2", folder: "A" }, { document_id: "3", folder: "A" }];
  fakeBrain(docs, { failOn: "2" });
  await assert.rejects(moveDocuments(docs, () => "B"), /Moved 1 of 3 files, then stopped: Forbidden/);
  assert.deepEqual(docs.map((d) => d.folder), ["B", "A", "A"]);
});

test("folders: the files under a folder come from the library read, including every page", async () => {
  invalidateResponses("pages");
  const pages = [
    { documents: [{ document_id: "1", folder: "A" }], has_more: true, next_cursor: "p2" },
    { documents: [{ document_id: "2", folder: "A / b" }, { document_id: "3", folder: "AB" }], has_more: false, next_cursor: null },
  ];
  let n = 0;
  globalThis.fetch = async () => reply({ total: 0, folders: {}, groups: [], ...pages[n++] });
  assert.deepEqual((await documentsUnder("A")).map((d) => d.document_id), ["1", "2"]);
});
