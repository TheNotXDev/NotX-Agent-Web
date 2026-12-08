import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = path.join(root, "index.html");
let mockAgentAuthorization = null;
let mockAgentPayload = null;
const server = http.createServer((req, res) => {
  const safe = new URL(req.url, "http://127.0.0.1").pathname;
  if (safe === "/api/agent/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", agent: "NotX" }));
    return;
  }
  if (safe === "/api/agent/v1/chat/completions" && req.method === "POST") {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", chunk => { raw += chunk; });
    req.on("end", () => {
      mockAgentAuthorization = req.headers.authorization || null;
      mockAgentPayload = JSON.parse(raw);
      res.writeHead(mockAgentAuthorization === "Bearer browser-test-token" ? 200 : 401, { "Content-Type": "application/json" });
      res.end(JSON.stringify(mockAgentAuthorization === "Bearer browser-test-token"
        ? { choices: [{ message: { role: "assistant", content: "Live local Agent response" } }] }
        : { error: "unauthorized" }));
    });
    return;
  }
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

async function completeOnboarding() {
  await page.getByText("Welcome to NotX", { exact: true }).waitFor();
  await page.locator("#modal-save").click();
  await page.locator("#setup-provider").waitFor();
  await page.locator("#setup-provider").selectOption("anthropic");
  await page.locator("#setup-model-id").fill("claude-test-model");
  await page.locator("#modal-save").click();
  await page.locator('[data-setup-permission="global"]').waitFor();
  await page.reload();
  await page.locator('[data-setup-permission="global"]').waitFor();
  await page.locator("#onboarding-back").click();
  assert.equal(await page.locator("#setup-provider").inputValue(), "anthropic");
  assert.equal(await page.locator("#setup-model-id").inputValue(), "claude-test-model");
  await page.locator("#modal-save").click();
  await page.locator('[data-setup-permission="global"]').waitFor();
  assert.equal(await page.locator('[data-setup-permission="global"]').isChecked(), false);
  await page.locator('[data-setup-permission="web"]').check();
  await page.locator("#modal-save").click();
  await page.locator("#setup-personality").waitFor();
  await page.locator("#setup-personality").selectOption("concise");
  await page.locator("#modal-save").click();
  await page.getByText("Ready to enter the workspace?").waitFor();
  await page.locator("#modal-save").click();
  await page.getByText("Your workspace is ready.").waitFor();
  await page.locator("#modal-save").click();
  await page.locator(".hero h2").waitFor();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
  assert.equal(saved.onboardingComplete, true);
  assert.equal(saved.setup.provider, "anthropic");
  assert.equal(saved.personality, "concise");
  assert.equal(saved.permissions.global, false);
  assert.equal(saved.permissions.web, true);
}

async function pass(name, fn) {
  await fn();
  console.log("PASS — " + name);
}

try {
  await pass("six-stage onboarding, responsive shell and workspace CRUD", async () => {
    await completeOnboarding();
    assert.match(await page.locator(".hero h2").innerText(), /You set the goal/i);
    for (const viewport of [{width:1440,height:900},{width:1024,height:900},{width:768,height:900}]) {
      await page.setViewportSize(viewport);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(width <= viewport.width, "Horizontal overflow at " + viewport.width + "px: " + width);
    }
    await page.setViewportSize({width:1440,height:1000});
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

    await page.locator("#agent-connect").click();
    await page.locator("#gateway-token").fill("browser-test-token");
    await page.locator("#modal-save").click();
    await page.getByText("Gateway reachable. Token will be verified securely on the first chat request.").waitFor();
    let stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("browser-test-token"), "Gateway token leaked into browser storage");

    await page.locator("#objective-input").fill("Continue with the live local Agent");
    await page.locator("#send-objective").click();
    await page.locator(".message.agent .bubble").getByText("Live local Agent response").waitFor();
    assert.equal(mockAgentAuthorization, "Bearer browser-test-token", "Agent bearer token was not forwarded to the local bridge");
    assert.equal(mockAgentPayload.messages.at(-1).content, "Continue with the live local Agent");
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("browser-test-token"), "Gateway token was persisted after live chat");

    await page.locator('.sidebar [data-route="providers"]').click();
    assert.equal(await page.locator('a.provider-logo-link[href="https://openai.com/"]').count(), 1);
    assert.equal(await page.locator('a.provider-name-link[href="https://openai.com/"]').count(), 1);
    await page.locator('[data-config-provider="openai"]').click();
    await page.locator("#model-id").fill("gpt-4.1-mini");
    await page.locator("#model-label").fill("QA model");
    await page.locator("#api-key").fill("sk-test-must-not-persist");
    await page.locator("#modal-save").click();
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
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
    const overflow = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      offenders: [...document.querySelectorAll("body *")].map(el => {
        const r = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, className: String(el.className || ""), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) };
      }).filter(x => x.right > 390 || x.left < 0).slice(0, 20)
    }));
    assert.ok(overflow.width <= 390, "Horizontal overflow on 390px viewport: " + JSON.stringify(overflow));

    await page.locator('[data-settings-tab="storage"]').click();
    await page.locator('[data-action="restart-onboarding"]').click();
    await page.getByText("Welcome to NotX").waitFor();
    await page.locator("[data-modal-close]").click();
    await page.locator("#mobile-menu").click();
    await page.locator('.sidebar [data-route="projects"]').click();
    assert.ok(!(await page.locator("#modal-backdrop").evaluate(el => el.classList.contains("open"))), "Skipped onboarding reopened on route change");
    await page.locator("#mobile-menu").click();
    await page.locator('.sidebar [data-route="settings"]').click();
    await page.locator('[data-settings-tab="storage"]').click();
    await page.locator('[data-action="restart-onboarding"]').click();
    await page.getByText("Welcome to NotX").waitFor();
    await page.locator("#modal-save").click();
    await page.locator("#setup-provider").waitFor();
    const restarted = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(restarted.onboardingComplete, false, "Restart setup did not reopen first-run state");
  });

  assert.deepEqual(pageErrors, [], "Browser page errors were reported: " + pageErrors.join("; "));
  console.log("All three browser smoke passes passed.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
