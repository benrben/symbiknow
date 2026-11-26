import { test, expect } from "../support/coverage";
import type { Doc, FactChanges, Library } from "../../src/shared/api/client";

const current: Doc = {
  document_id: "fact-changes-file",
  version: "v2",
  filename: "setup.md",
  mime_type: "text/markdown",
  status: "indexed",
  size: 120,
  created_at: "2026-11-26T10:00:00Z",
};
const first: Doc = { ...current, version: "v1", size: 100, created_at: "2026-11-25T10:00:00Z" };
const library: Library = {
  library_id: "fact-changes-fixture",
  documents: [current],
  total: 1,
  library_total: 1,
  has_more: false,
  folders: {},
  groups: [],
  processing: false,
  max_file_bytes: 10 * 1024 * 1024,
  max_chunk_bytes: 1024 * 1024,
  index_revision: "fact-changes-index-v1",
  organization_revision: "fact-changes-organization-v1",
};
const changes: FactChanges = {
  document_id: current.document_id,
  version: "v2",
  previous: "v1",
  counts: { changed: 1, same_fact: 1, added: 1, removed: 0, unjudged: 0 },
  items: [
    { kind: "changed", old: "The backend listens on port 9000.", new: "The backend listens on port 8765.", score: 4.2 },
    { kind: "same_fact", old: "Install the packages with uv sync.", new: "Install all the packages with uv sync first.", score: -3.1 },
    { kind: "added", new: "The frontend dev server uses port 5173." },
  ],
};

test("version history lists the facts that changed since the previous version", async ({ page }) => {
  const changeRequests: URLSearchParams[] = [];
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const action = url.pathname.split("/").at(-1);
    if (action === "library") return route.fulfill({ json: library });
    if (action === "progress") return route.fulfill({ json: {
      index_revision: library.index_revision,
      organization_revision: library.organization_revision,
      processing: false,
    } });
    if (action === "jev-decisions") return route.fulfill({ json: { decisions: [], has_more: false } });
    if (action === "document") return route.fulfill({ json: {
      document: current,
      current_version: "v2",
      organization: null,
      evidence: [],
      connections: [],
      versions: [current],
    } });
    if (action === "original") return route.fulfill({ contentType: "text/plain", body: "The backend listens on port 8765." });
    if (action === "history") return route.fulfill({ json: {
      total: 2, head: "v2", offset: 0, has_more: false,
      versions: [{ ...current, fact_changes: changes.counts }, first],
    } });
    if (action === "changes") {
      changeRequests.push(url.searchParams);
      return route.fulfill({ json: changes });
    }
    return route.fulfill({ status: 404, json: { error: `Unexpected fixture request: ${action}` } });
  });

  await page.goto("/");
  await page.getByLabel("File layout").selectOption("list");
  await page.getByRole("button", { name: `Select ${current.filename}`, exact: true }).dblclick();
  const inspector = page.locator(".inspector");
  await inspector.getByRole("tab", { name: "Versions", exact: true }).click();

  const toggle = inspector.getByRole("button", { name: "1 fact changed · 1 added" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(changeRequests).toHaveLength(0); // the list loads only when asked for
  await toggle.click();
  const list = inspector.getByRole("region", { name: "What changed in v2" });
  await expect(list).toContainText("Since v1 · 1 reworded line kept the same fact");
  await expect(list.locator("li[data-kind=changed] del")).toHaveText("The backend listens on port 9000.");
  await expect(list.locator("li[data-kind=changed] ins")).toHaveText("The backend listens on port 8765.");
  await expect(list.locator("li[data-kind=added]")).toContainText("The frontend dev server uses port 5173.");
  await expect(list.locator("li[data-kind=same_fact]")).toHaveCount(0);
  expect(changeRequests[0].get("id")).toBe(current.document_id);
  expect(changeRequests[0].get("version")).toBe("v2");
  // The first version has nothing to compare with, so it shows no change line.
  await expect(inspector.locator(".version-entry").nth(1).locator(".fact-changes")).toHaveCount(0);
});
