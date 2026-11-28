// Mounts a host page that shows BrainApp and proves the package leaves the page alone.
// usage: node scripts/brain/check-host.mjs <url of a page that shows the brain on ?tab=brain>
import { chromium } from "@playwright/test";

const url = process.argv[2];
if (!url) { console.error("usage: check-host.mjs <url>"); process.exit(2); }
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  // Count what the page's globals are asked to do, from the first script on.
  window.__calls = [];
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    target.addEventListener = (type, ...rest) => { window.__calls.push((target === window ? "window." : "document.") + type); return add(type, ...rest); };
  }
  const push = history.pushState.bind(history), replace = history.replaceState.bind(history);
  history.pushState = (...a) => { window.__calls.push("history.pushState"); return push(...a); };
  history.replaceState = (...a) => { window.__calls.push("history.replaceState"); return replace(...a); };
  window.addEventListener("hashchange", () => window.__calls.push("hashchange"));
});
await page.goto(url.replace(/tab=\w+/, "tab=overview"));
await page.waitForTimeout(800);
const snapshot = () => page.evaluate(() => ({
  title: document.title, href: location.href, history: history.length,
  htmlClass: document.documentElement.className, htmlStyle: document.documentElement.getAttribute("style"),
  htmlAttrs: document.documentElement.getAttributeNames().sort().join(","),
  bodyClass: document.body.className, bodyStyle: document.body.getAttribute("style"), bodyAttrs: document.body.getAttributeNames().sort().join(","),
  head: document.head.innerHTML.length, bodyChildren: [...document.body.children].map((c) => c.tagName + "#" + c.id).join(","),
}));
const before = await snapshot();
const listenersBefore = (await page.evaluate(() => window.__calls)).length;
await page.getByRole("button", { name: "brain", exact: true }).click();
await page.waitForSelector(".brain-root .brain-nav");
await page.waitForTimeout(2500);
// Use it: screens, search, the reader, a dialog, a menu, the host's own shortcut keys.
for (const i of [1, 2, 3, 4, 5, 6, 0]) { await page.locator(".brain-nav button").nth(i).click(); await page.waitForTimeout(500); }
await page.locator(".file-select").first().dblclick(); await page.waitForTimeout(1000);
await page.locator(".notes-trigger, .row-menu").first().click().catch(() => {}); await page.waitForTimeout(400);
await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
await page.locator("header strong").click();
await page.keyboard.press("Control+k"); await page.keyboard.press("Escape"); await page.keyboard.press("ArrowDown");
await page.waitForTimeout(500);
// Leave the brain: nothing of it may stay on the page.
await page.getByRole("button", { name: "overview", exact: true }).click();
await page.waitForTimeout(800);
const after = await snapshot();
const calls = (await page.evaluate(() => window.__calls)).slice(listenersBefore);
const leaked = { portals: await page.evaluate(() => [...document.body.children].filter((c) => c.id !== "root" && c.tagName !== "SCRIPT").map((c) => c.tagName + "." + c.className)) };
const diffs = Object.keys(before).filter((k) => before[k] !== after[k]).map((k) => `${k}: ${JSON.stringify(before[k])} -> ${JSON.stringify(after[k])}`);
const bad = calls.filter((c) => /history|hashchange/.test(c));
console.log("page globals before/after:", diffs.length ? diffs : "unchanged (title, address, history length, <html>, <body>, <head>)");
console.log("global listeners added while the brain ran (all removed with it?):", [...new Set(calls)]);
console.log("history or hash changes:", bad.length ? bad : "none");
console.log("left in <body> after leaving:", leaked.portals.length ? leaked.portals : "nothing");
await browser.close();
process.exit(diffs.length || bad.length ? 1 : 0);
