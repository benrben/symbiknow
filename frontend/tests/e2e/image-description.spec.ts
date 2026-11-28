import { test, expect } from "../support/coverage";
import type { Page } from "@playwright/test";
import type { Doc, Library } from "../../src/shared/api/client";

// Search reads text only: an image uploads with a description, and an image without one can be described later.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const imageId = "6f2d0a52-6c7e-4c8e-9a51-2f0b7d6f1c11";

async function library(page: Page, documents: Doc[] = []) {
  const base: Library = await (await page.request.get("/api/library?limit=60")).json();
  await page.route("**/api/library?*", (route) => route.fulfill({ json: {
    ...base, documents, total: documents.length, library_total: documents.length,
    has_more: false, next_cursor: null, folders: { "": documents.length }, groups: [],
    processing: false, taxonomy_has_more: false,
  } }));
}

test("an image waits for its description, then uploads with it; other files upload at once", async ({ page }) => {
  await library(page, [{ document_id: "c0ffee00-0000-4000-8000-000000000002", version: "v1", filename: "plan.md",
    mime_type: "text/markdown", status: "indexed", folder: "", groups: [] }]);
  const uploads: Record<string, unknown>[] = [];
  await page.route("**/api/upload", async (route) => {
    const item = route.request().postDataJSON().files[0];
    uploads.push(item);
    return route.fulfill({ json: { files: [{
      document_id: item.filename === "board.png" ? imageId : "b1c2d3e4-0000-4000-8000-000000000001",
      version: "v1", filename: item.filename, mime_type: item.mime_type, status: "indexed", stored: true,
      description: item.description,
    }] } });
  });
  await page.goto("/");
  await page.getByLabel("Upload files", { exact: true }).setInputFiles([
    { name: "board.png", mimeType: "image/png", buffer: PNG },
    { name: "notes.md", mimeType: "text/markdown", buffer: Buffer.from("# Notes") },
  ]);
  const imports = page.getByRole("region", { name: "File imports" });
  await expect(imports).toContainText("Describe this image to upload it");
  await expect.poll(() => uploads.map((u) => u.filename)).toEqual(["notes.md"]);

  const upload = imports.getByRole("button", { name: "Upload with description" });
  await expect(upload).toBeDisabled();
  await imports.getByLabel("What does this image show, and what is it for?")
    .fill("Whiteboard photo of the release plan, used in the Friday review.");
  await upload.click();
  await expect.poll(() => uploads.map((u) => u.filename)).toEqual(["notes.md", "board.png"]);
  expect(uploads[1].description).toBe("Whiteboard photo of the release plan, used in the Friday review.");
  expect(uploads[0].description).toBeUndefined();
  await expect(imports).not.toContainText("Describe this image to upload it");
});

test("an image without a description can be described from the reader as a new version", async ({ page }) => {
  const image: Doc = {
    document_id: imageId, version: "v1", filename: "board.png", mime_type: "image/png",
    status: "needs_description", folder: "", groups: [],
  };
  await library(page, [image]);
  let head: Doc = image;
  const described: Record<string, unknown>[] = [];
  await page.route("**/api/document?**", (route) => route.fulfill({ json: {
    document: head,
    current_version: head.version,
    organization: { ...head, status: head.description ? "indexed" : "needs_description" },
    organization_review: {},
    evidence: [],
    connections: [],
    versions: [head],
  } }));
  await page.route("**/api/original?**", (route) => route.fulfill({ contentType: "image/png", body: PNG }));
  await page.route("**/api/describe", async (route) => {
    const body = route.request().postDataJSON();
    described.push(body);
    head = { ...image, version: "v2", description: body.description, status: "indexed" };
    return route.fulfill({ json: { ...head, stored: true } });
  });

  await page.goto("/");
  await page.getByLabel("File layout").selectOption("list");
  await page.getByRole("button", { name: "Select board.png", exact: true }).dblclick();
  const panel = page.getByRole("region", { name: "Image description" });
  await expect(panel).toContainText("This image is stored but not searchable yet");
  await panel.getByLabel("What does this image show, and what is it for?")
    .fill("Whiteboard photo of the release plan.");
  await panel.getByRole("button", { name: "Save as new version" }).click();
  await expect.poll(() => described.length).toBe(1);
  expect(described[0]).toMatchObject({
    document_id: imageId, expected_version: "v1", description: "Whiteboard photo of the release plan.",
  });
  await expect(panel).toContainText("Whiteboard photo of the release plan.");
  await expect(panel.getByRole("button", { name: "Change description" })).toBeVisible();
});
