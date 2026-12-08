import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = path.join(root, "index.html");
const server = http.createServer((req, res) => {
  const safe = new URL(req.url, "http://127.0.0.1").pathname;
  const requested = path.join(root, safe === "/" ? "index.html" : safe.replace(/^\/+/, ""));
  if (!requested.startsWith(root) || !fs.existsSync(requested)) {
    res.writeHead(404); res.end("Not found"); return;
  }
  res.writeHead(200, { "Content-Type": requested.endsWith(".html") ? "text/html; charset=utf-8" : "text/plain" });
  fs.createReadStream(requested).pipe(res);
});

await new Promise(resolve => server.listen(4173, "127.0.0.1", resolve));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));
const transparentPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/jV8AAAAASUVORK5CYII=", "base64");
await page.route("https://raw.githubusercontent.com/**", route => route.fulfill({ status: 200, contentType: "image/png", body: transparentPng }));
await page.goto("http://127.0.0.1:4173", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".hero h2");

async function pass(name, fn) {
  await fn();
  console.log("PASS — " + name);
}

try {
  await pass("workspace navigation, projects and knowledge CRUD", async () => {
    assert.match(await page.locator(".hero h2").innerText(), /You set the goal/i);
    await page.locator('.sidebar [data-route="projects"]').click();
    await page.locator('[data-action="new-project"]').click();
    await page.locator("#project-name").fill("Browser QA Workspace");
    await page.locator("#project-description").fill("Created by automated browser acceptance.");
    await page.locator("#modal-save").click();
    await page.getByText("Browser QA Workspace", { exact: true }).waitFor();

    await page.locator('.sidebar [data-route="knowledge"]').click();
    await page.locator('.page-head [data-action="new-note"]').click();
    await page.locator("#note-title").fill("Acceptance Note");
    await page.locator("#note-body").fill("A small piece of local workspace knowledge.");
    await page.locator("#modal-save").click();
    await page.getByText("Acceptance Note", { exact: true }).waitFor();
    await page.locator("#knowledge-search").fill("small piece");
    await page.getByText("Acceptance Note", { exact: true }).waitFor();
  });

  await pass("objective chat, provider links and credential safety", async () => {
    await page.locator('.sidebar [data-route="chat"]').click();
    await page.locator("#objective-input").fill("Prepare a short project research summary");
    await page.locator("#send-objective").click();
    await page.locator(".message.user .bubble").getByText("Prepare a short project research summary").waitFor();
    await page.locator(".message.demo .bubble").getByText(/DEMO NOTICE/i).waitFor();

    await page.locator('.sidebar [data-route="providers"]').click();
    assert.equal(await page.locator('a.provider-logo-link[href="https://openai.com/"]').count(), 1);
    assert.equal(await page.locator('a.provider-name-link[href="https://openai.com/"]').count(), 1);
    await page.locator('[data-config-provider="openai"]').click();
    await page.locator("#model-id").fill("gpt-4.1-mini");
    await page.locator("#model-label").fill("QA model");
    await page.locator("#api-key").fill("sk-test-must-not-persist");
    await page.locator("#modal-save").click();
    const stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("sk-test-must-not-persist"), "API key leaked into browser storage");
    assert.ok(stored.includes("gpt-4.1-mini"), "Non-secret model metadata was not saved");
  });

  await pass("mobile navigation, theme removal and safe settings", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#mobile-menu").click();
    assert.ok(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")));
    assert.equal(await page.locator("#mobile-menu").getAttribute("aria-expanded"), "true");
    await page.locator('.sidebar [data-route="settings"]').click();
    assert.ok(!(await page.locator("#sidebar").evaluate(el => el.classList.contains("open"))));
    await page.locator('[data-settings-tab="permissions"]').click();
    await page.locator('[data-permission="web"]').check();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(saved.permissions.web, true);
    assert.equal(await page.locator('[data-settings-tab="theme"]').count(), 0);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, "Horizontal overflow on 390px viewport: " + width);
  });

  assert.deepEqual(pageErrors, [], "Browser page errors were reported: " + pageErrors.join("; "));
  console.log("All three browser smoke passes passed.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
