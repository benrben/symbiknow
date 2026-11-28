import { test, expect } from "../support/coverage";
import type { Page } from "@playwright/test";
import type { Doc, LineNote, Library } from "../../src/shared/api/client";

// Notes on lines: the reader lists a file's open notes and a person checks each one with a reason.
const deploy: Doc = {
  document_id: "notes-deploy", version: "v2", filename: "deploy.md", mime_type: "text/markdown",
  status: "indexed", folder: "Engineering", groups: [], created_at: "2026-11-26T10:00:00Z",
};
const setup: Doc = {
  document_id: "notes-setup", version: "v3", filename: "setup.md", mime_type: "text/markdown",
  status: "indexed", folder: "Engineering", groups: [], created_at: "2026-11-26T11:00:00Z",
};
const note = (over: Partial<LineNote>): LineNote => ({
  id: "n1", document_id: deploy.document_id, version: "v2", line: "Open http://localhost:9000 after the start.",
  line_number: 3, kind: "may_be_outdated", status: "open", author: "brain",
  message: "May be outdated: setup.md v3 changed “The backend listens on port 9000.” to “The backend listens on port 8765.”",
  supporters: 1, details: ["9000"],
  proof: { document_id: setup.document_id, version: "v3", previous: "v2", filename: "setup.md",
    old: "The backend listens on port 9000.", new: "The backend listens on port 8765." },
  ...over,
});
const first = note({});
const second = note({ id: "n2", kind: "agent", author: "codex", line: "Run the tests before you push.", line_number: 7,
  message: "The tests now also need the frontend build.", proof: {} });
const closed = note({ id: "n3", status: "applied", line: "Port 9000 is the default.", line_number: 1,
  resolved_by: "person", reason: "Changed the port in this line." });
const other = note({ id: "n4", document_id: setup.document_id, version: "v3", kind: "agent", author: "claude",
  line: "Install with uv sync.", line_number: 2, message: "Mention that uv must be 0.5 or newer.", proof: {} });

async function openLibrary(page: Page, notes: LineNote[]) {
  const base: Library = await (await page.request.get("/api/library?limit=60")).json();
  const documents = [deploy, setup];
  await page.route("**/api/library?*", (route) => route.fulfill({ json: {
    ...base, documents, total: 2, library_total: 2, has_more: false, next_cursor: null,
    folders: { Engineering: 2 }, groups: [], processing: false, taxonomy_has_more: false,
  } }));
  await page.route("**/api/document?**", (route) => {
    const id = new URL(route.request().url()).searchParams.get("id");
    const document = documents.find((d) => d.document_id === id) || deploy;
    return route.fulfill({ json: {
      document, current_version: document.version, organization: document, organization_review: {},
      evidence: [], connections: [], versions: [document],
    } });
  });
  await page.route("**/api/original?**", (route) => route.fulfill({ contentType: "text/plain", body: "The backend listens on port 8765." }));
  const notesRequests: URLSearchParams[] = [];
  await page.route("**/api/notes?**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    notesRequests.push(params);
    const id = params.get("id"), status = params.get("status") || "open";
    const found = notes.filter((n) => (!id || n.document_id === id) && (status === "all" || n.status === status))
      .map((n) => { const d = documents.find((doc) => doc.document_id === n.document_id)!;
        return { ...n, filename: d.filename, mime_type: d.mime_type }; });
    return route.fulfill({ json: { notes: found, count: found.length } });
  });
  const checks: Record<string, unknown>[] = [];
  await page.route("**/api/check-note", (route) => {
    const body = route.request().postDataJSON();
    checks.push(body);
    if (!String(body.reason || "").trim()) return route.fulfill({ status: 400, json: { error: "reason is required" } });
    if (body.note_id === "n2" && body.outcome === "rejected")
      return route.fulfill({ status: 400, json: { error: "Nobody checks their own note; ask another agent or a person" } });
    const target = notes.find((n) => n.id === body.note_id)!;
    Object.assign(target, { status: body.outcome, resolved_by: "person", reason: body.reason });
    return route.fulfill({ json: target });
  });
  await page.goto("/");
  await page.getByLabel("File layout").selectOption("list");
  return { checks, notesRequests };
}

const openReader = async (page: Page, name: string) => {
  await page.getByRole("button", { name: `Select ${name}`, exact: true }).dblclick();
  return page.locator(".inspector");
};

test("the reader lists open notes with the exact line and proof, and Mark applied needs a reason", async ({ page }, testInfo) => {
  const { checks, notesRequests } = await openLibrary(page, [{ ...first }, { ...second }, { ...closed }]);
  const inspector = await openReader(page, "deploy.md");
  const section = inspector.getByRole("region", { name: "Notes", exact: true });
  await expect(section).toContainText("Notes");
  await expect(section.locator(".notes-count")).toHaveText("2");
  expect(notesRequests.some((p) => p.get("id") === deploy.document_id && p.get("status") === "all")).toBe(true);

  const item = section.locator(".note").filter({ hasText: "May be outdated" });
  await expect(item.locator(".note-line")).toContainText("Open http://localhost:9000 after the start.");
  await expect(item.locator(".note-line")).toContainText("Line 3");
  await expect(item.locator("del")).toHaveText("The backend listens on port 9000.");
  await expect(item.locator("ins")).toHaveText("The backend listens on port 8765.");
  await expect(item.getByRole("button", { name: "See setup.md v3" })).toBeVisible();

  await item.getByRole("button", { name: "Mark applied", exact: true }).click();
  const save = item.getByRole("button", { name: "Save as applied" });
  await expect(save).toBeDisabled(); // a reason is required
  expect(checks).toHaveLength(0);
  await item.getByRole("textbox").fill("Changed the port to 8765 in this line.");
  await page.screenshot({ path: testInfo.outputPath("reader-notes.png") });
  await save.click();
  await expect.poll(() => checks).toEqual([
    { note_id: "n1", outcome: "applied", reason: "Changed the port to 8765 in this line." },
  ]);

  // The list refreshes: one open note is left and the closed notes can be shown.
  await expect(section.locator(".notes-count")).toHaveText("1");
  await expect(section.locator(".note").filter({ hasText: "May be outdated" })).toHaveCount(0);
  await section.getByRole("button", { name: "Show 2 closed notes" }).click();
  await expect(section).toContainText("Applied by person: Changed the port to 8765 in this line.");
  await expect(section).toContainText("Applied by person: Changed the port in this line.");
});

test("Not needed sends the rejected outcome and shows a refusal from the server", async ({ page }) => {
  const { checks } = await openLibrary(page, [{ ...first }, { ...second }]);
  const inspector = await openReader(page, "deploy.md");
  const section = inspector.getByRole("region", { name: "Notes", exact: true });

  const agent = section.locator(".note").filter({ hasText: "The tests now also need the frontend build." });
  await expect(agent).toContainText("Left by codex");
  await agent.getByRole("button", { name: "Not needed", exact: true }).click();
  await agent.getByRole("textbox").fill("The build is not part of the tests.");
  await agent.getByRole("button", { name: "Save as not needed" }).click();
  await expect(agent.getByRole("alert")).toContainText("Nobody checks their own note");
  expect(checks).toEqual([{ note_id: "n2", outcome: "rejected", reason: "The build is not part of the tests." }]);
  await agent.getByRole("button", { name: "Cancel" }).click();

  const outdated = section.locator(".note").filter({ hasText: "May be outdated" });
  await outdated.getByRole("button", { name: "Not needed", exact: true }).click();
  await outdated.getByRole("textbox").fill("This line is about the old test server.");
  await outdated.getByRole("button", { name: "Save as not needed" }).click();
  await expect.poll(() => checks.at(-1)).toEqual({
    note_id: "n1", outcome: "rejected", reason: "This line is about the old test server.",
  });
  await expect(section.locator(".notes-count")).toHaveText("1");
  await expect(section.getByRole("button", { name: "Show 1 closed note" })).toBeVisible();
});

test("the proof link opens the file and version that changed", async ({ page }) => {
  await openLibrary(page, [{ ...first }]);
  const inspector = await openReader(page, "deploy.md");
  await inspector.getByRole("button", { name: "See setup.md v3" }).click();
  await expect(inspector.getByRole("heading", { level: 2 })).toContainText("setup");
});

test("a file with no notes shows no Notes section", async ({ page }) => {
  await openLibrary(page, [{ ...first }]);
  const inspector = await openReader(page, "setup.md");
  await expect(inspector.getByRole("tab", { name: "Document" })).toBeVisible();
  await expect(inspector.getByRole("region", { name: "Notes", exact: true })).toHaveCount(0);
});

test("the library Notes view groups every open note by file and opens the file", async ({ page }, testInfo) => {
  await openLibrary(page, [{ ...first }, { ...second }, { ...closed }, { ...other }]);
  const trigger = page.getByRole("button", { name: /^Notes/ });
  await expect(trigger.locator(".status-pill")).toHaveText("3"); // closed notes are not counted
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Notes", exact: true });
  const deployGroup = dialog.getByRole("region", { name: "deploy.md" });
  await expect(deployGroup.locator("li")).toHaveCount(2);
  await expect(deployGroup).toContainText("Line 3");
  await expect(deployGroup).toContainText("May be outdated");
  await expect(deployGroup).toContainText("Line 7");
  const setupGroup = dialog.getByRole("region", { name: "setup.md" });
  await expect(setupGroup).toContainText("Mention that uv must be 0.5 or newer.");
  await page.screenshot({ path: testInfo.outputPath("library-notes.png") });

  await setupGroup.getByRole("button", { name: /Mention that uv/ }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".inspector").getByRole("heading", { level: 2 })).toContainText("setup");
});

test("the library Notes view says so when nothing needs a check", async ({ page }) => {
  await openLibrary(page, [{ ...closed }]);
  const trigger = page.getByRole("button", { name: /^Notes/ });
  await expect(trigger.locator(".status-pill")).toHaveCount(0);
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Notes", exact: true })).toContainText("No open notes");
});
