import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(
  new URL("../../src/features/reader/pageBoxes.ts", import.meta.url),
  "utf8",
);
const js = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const { evidenceBoxes, evidencePage, pageSize } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
// A real Docling item from a Letter page (612 x 792 points), counted up from the page bottom.
const letter = { width: 612, height: 792 };
const item = { page_no: 2, bbox: { l: 72, t: 720, r: 540, b: 680, coord_origin: "BOTTOMLEFT" } };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("a bottom-left Docling box becomes a top-left share of the page", () => {
  const [box] = evidenceBoxes([item], 2, letter);
  near(box.left, (100 * 72) / 612);
  near(box.top, (100 * (792 - 720)) / 792);
  near(box.width, (100 * 468) / 612);
  near(box.height, (100 * 40) / 792);
});
test("a top-left box keeps its top, and a missing origin means bottom-left (Docling's PDF default)", () => {
  const [top] = evidenceBoxes([{ page_no: 1, bbox: { l: 0, t: 100, r: 306, b: 150, coord_origin: "TOPLEFT" } }], 1, letter);
  near(top.top, (100 * 100) / 792);
  near(top.height, (100 * 50) / 792);
  const [plain] = evidenceBoxes([{ page_no: 2, bbox: { l: 72, t: 720, r: 540, b: 680 } }], 2, letter);
  near(plain.top, (100 * 72) / 792);
});
test("only boxes on the shown page are drawn, clipped to the page, and nothing without a size", () => {
  assert.deepEqual(evidenceBoxes([item], 1, letter), []);
  assert.deepEqual(evidenceBoxes([item], 2, undefined), []);
  assert.deepEqual(evidenceBoxes([{ page_no: 2 }], 2, letter), []);
  const [clipped] = evidenceBoxes([{ page_no: 2, bbox: { l: -10, t: 900, r: 700, b: 700 } }], 2, letter);
  near(clipped.left, 0);
  near(clipped.top, 0);
  near(clipped.width, 100);
  assert.deepEqual(evidenceBoxes([{ page_no: 2, bbox: { l: 10, t: 10, r: 10, b: 5 } }], 2, letter), []);
});
test("the passage opens on its first page that has a box", () => {
  assert.equal(evidencePage([{ page_no: 1 }, item, { page_no: 3, bbox: item.bbox }]), 2);
  assert.equal(evidencePage([{ page_no: 1 }]), undefined);
  assert.equal(evidencePage(undefined), undefined);
});
test("the page size header is read strictly", () => {
  assert.deepEqual(pageSize("612 792"), letter);
  assert.equal(pageSize(null), undefined);
  assert.equal(pageSize("612"), undefined);
  assert.equal(pageSize("0 792"), undefined);
});
