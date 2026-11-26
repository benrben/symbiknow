import { test, expect } from "../support/coverage";
import type { Page } from "@playwright/test";
import type { Doc, Library, SearchResponse } from "../../src/shared/api/client";

// Ask is local: the answer is the passage a local check found, or an honest "not found".
const passage = (id: string, text: string) => ({
  evidence_id: `${id}:v2:t0`, text, basis: "text", provenance: {},
});
const answering: Doc = {
  document_id: "ask-answering", version: "v2", filename: "storage-decisions.md", mime_type: "text/markdown",
  status: "indexed", folder: "Engineering", groups: [], created_at: "2026-11-26T10:00:00Z",
  evidence: [passage("ask-answering", "Each update is saved as a new version. Earlier files stay available.")],
  answer_check: { status: "answers", score: 5.2, evidence_id: "ask-answering:v2:t0" },
};
const related: Doc = {
  document_id: "ask-related", version: "v2", filename: "retrieval-notes.md", mime_type: "text/markdown",
  status: "indexed", folder: "Research", groups: [], created_at: "2026-11-25T10:00:00Z",
  evidence: [passage("ask-related", "Semantic search finds useful evidence over content.")],
  answer_check: { status: "related", score: -1.4, evidence_id: "ask-related:v2:t0" },
};

async function openAsk(page: Page, ask: SearchResponse) {
  const base: Library = await (await page.request.get("/api/library?limit=60")).json();
  const documents = [answering, related];
  await page.route("**/api/library?*", (route) => route.fulfill({ json: {
    ...base, documents, total: documents.length, library_total: documents.length, has_more: false,
    next_cursor: null, folders: { Engineering: 1, Research: 1 }, groups: [], processing: false,
    taxonomy_has_more: false,
  } }));
  const requests: Record<string, unknown>[] = [];
  await page.route("**/api/ask", (route) => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ json: ask });
  });
  await page.route("**/api/document?**", (route) => {
    const id = new URL(route.request().url()).searchParams.get("id");
    const document = documents.find((d) => d.document_id === id) || answering;
    return route.fulfill({ json: {
      document, current_version: document.version, organization: document, organization_review: {},
      evidence: document.evidence, connections: [], versions: [document],
    } });
  });
  await page.route("**/api/notes?**", (route) => route.fulfill({ json: { notes: [], count: 0 } }));
  await page.goto("/");
  await page.getByLabel("File layout").selectOption("list");
  await page.getByRole("group", { name: "Search or ask", exact: true }).getByRole("button", { name: "Ask", exact: true }).click();
  await page.getByLabel("Search your knowledge").fill("How are updates stored?");
  await page.getByLabel("Search your knowledge").press("Enter");
  return requests;
}

test("an answered question shows the file, version and exact passage, and opens it in the reader", async ({ page }, testInfo) => {
  const requests = await openAsk(page, {
    matches: [answering, related],
    answer: { status: "answered", document_id: answering.document_id, version: "v2",
      evidence_id: "ask-answering:v2:t0", score: 5.2 },
  });
  const answer = page.getByRole("region", { name: "Answer", exact: true });
  await expect(answer).toContainText("Answer found");
  await expect(answer).toContainText("storage-decisions.md");
  await expect(answer).toContainText("v2");
  await expect(answer.locator("mark")).toHaveText("Each update is saved as a new version. Earlier files stay available.");
  await expect(answer).toContainText("Fairly sure");
  await expect(answer).not.toContainText("%");
  expect(requests[0]).toMatchObject({ query: "How are updates stored?" });

  // Only the file whose passage answers carries the mark; a related file shows nothing special.
  await page.screenshot({ path: testInfo.outputPath("ask-answered.png") });
  const rows = page.locator(".file-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Answers the question");
  await expect(rows.nth(1)).not.toContainText("Answers the question");

  await answer.getByRole("button", { name: "Open in reader" }).click();
  const inspector = page.locator(".inspector");
  await expect(inspector.getByRole("tab", { name: "Evidence" })).toHaveAttribute("aria-selected", "true");
  await expect(inspector.getByRole("region", { name: "Search evidence" })).toContainText(
    "Each update is saved as a new version.",
  );
  await expect(inspector.getByRole("region", { name: "Search evidence" })).toContainText("The highlighted passage answers the question.");
});

test("a question nothing answers says not found and still lists the related files", async ({ page }, testInfo) => {
  await openAsk(page, {
    matches: [{ ...related }],
    answer: { status: "not_found", score: 0.8, reason: "Best passage scored 0.800, below the cut-off 3" },
  });
  const answer = page.getByRole("region", { name: "Answer", exact: true });
  await expect(answer).toContainText("Not found in your files");
  await expect(page.locator(".file-row")).toHaveCount(1);
  await expect(page.locator(".file-row")).toContainText("retrieval-notes.md");
  await expect(page.locator(".file-row")).not.toContainText("Answers the question");
  await expect(answer.locator("mark")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("ask-not-found.png") });
});

test("when answer checking is unavailable the results are still shown and nothing is called an answer", async ({ page }, testInfo) => {
  await openAsk(page, {
    matches: [{ ...related, answer_check: undefined }],
    answer: { status: "unavailable", reason: "Answer checking is switched off" },
  });
  const answer = page.getByRole("region", { name: "Answer", exact: true });
  await expect(answer).toContainText("Answer checking unavailable");
  await expect(answer).toContainText("does not mean the answer is missing");
  await expect(page.locator(".file-row")).toHaveCount(1);
  await expect(page.locator(".file-row")).not.toContainText("Answers the question");
  await page.screenshot({ path: testInfo.outputPath("ask-unavailable.png") });
});

test("a not found answer with no files at all explains itself once", async ({ page }) => {
  await openAsk(page, { matches: [], answer: { status: "not_found", reason: "No passage was retrieved for this question" } });
  await expect(page.getByRole("heading", { name: "Not found in your files" })).toHaveCount(1);
});
