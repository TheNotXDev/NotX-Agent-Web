import { chromium as cdpClient } from "playwright-core";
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
const cdpEndpoint = process.env.NOTX_OBSCURA_CDP_URL || "http://127.0.0.1:9222";
const browser = await cdpClient.connectOverCDP(cdpEndpoint, { timeout: 15000 });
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
    await page.locator('.sidebar nav [data-route="projects"]').click();
    await page.locator('[data-action="new-project"]').click();
    await page.locator("#project-name").fill("Browser QA Workspace");
    await page.locator("#project-description").fill("Created by automated browser acceptance.");
    await page.locator("#modal-save").click();
    await page.getByText("Browser QA Workspace", { exact: true }).waitFor();

    await page.locator('.sidebar nav [data-route="knowledge"]').click();
    await page.locator('.page-head [data-action="new-note"]').click();
    await page.locator("#note-title").fill("Acceptance Note");
    await page.locator("#note-body").fill("A small piece of local workspace knowledge.");
    await page.locator("#modal-save").click();
    await page.getByText("Acceptance Note", { exact: true }).waitFor();
    await page.locator("#knowledge-search").fill("small piece");
    await page.getByText("Acceptance Note", { exact: true }).waitFor();
    const browserProjectId = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}").projects.find(p => p.name === "Browser QA Workspace").id);
    await page.locator('.sidebar nav [data-route="projects"]').click();
    await page.locator('[data-select-project="personal"]').click();
    await page.locator('.sidebar nav [data-route="overview"]').click();
    assert.equal(await page.locator('.stat:has-text("Objectives") strong').innerText(), "0");
    assert.equal(await page.locator('.stat:has-text("Knowledge items") strong').innerText(), "0");
    await page.locator('.sidebar nav [data-route="knowledge"]').click();
    await page.getByText("No knowledge added yet").waitFor();
    assert.equal(await page.getByText("Acceptance Note", { exact: true }).count(), 0);
    await page.locator('.sidebar nav [data-route="projects"]').click();
    await page.locator('[data-select-project="' + browserProjectId + '"]').click();
    await page.locator('.sidebar nav [data-route="overview"]').click();
    assert.equal(await page.locator('.stat:has-text("Objectives") strong').innerText(), "0");
    assert.equal(await page.locator('.stat:has-text("Knowledge items") strong').innerText(), "1");
    await page.locator('.sidebar nav [data-route="knowledge"]').click();
    await page.getByText("Acceptance Note", { exact: true }).waitFor();
  });

  await pass("objective chat, provider links and credential safety", async () => {
    await page.locator('.sidebar nav [data-route="chat"]').click();
    assert.equal(await page.locator("#chat-attachment").getAttribute("aria-label"), "Attach a plain-text file, maximum 32 KB");
    assert.equal(await page.locator('[data-action="attach-file"]').getAttribute("aria-controls"), "chat-attachment");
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

    const uploadFixture = path.join(root, "tests", ".obscura-upload-smoke.md");
    fs.writeFileSync(uploadFixture, "Key finding: the local Agent gateway accepts chat-completion requests.");
    const uploadSession = await page.context().newCDPSession(page);
    try {
      const document = await uploadSession.send("DOM.getDocument");
      const input = await uploadSession.send("DOM.querySelector", {
        nodeId: document.root.nodeId,
        selector: "#chat-attachment"
      });
      assert.ok(input.nodeId, "Obscura did not find the chat attachment input");
      await uploadSession.send("DOM.setFileInputFiles", {
        files: [uploadFixture],
        nodeId: input.nodeId
      });
      const fileInputState = await page.locator("#chat-attachment").evaluate(input => ({
        value: input.value,
        files: Array.from(input.files || []).map(file => ({
          name: file.name,
          size: file.size,
          textMethod: typeof file.text,
          fileReader: typeof FileReader
        }))
      }));
      console.log("OBSCURA_FILE_INPUT_DIAGNOSTIC", JSON.stringify(fileInputState));
      await page.locator("#chat-attachment").evaluate(input => input.dispatchEvent(new Event("change", { bubbles: true })));
      await page.waitForTimeout(500);
      const attachmentState = await page.locator("#attachment-preview").evaluate(node => ({
        hidden: node.hidden,
        text: node.textContent,
        toast: document.querySelector("#toast")?.textContent || ""
      }));
      console.log("OBSCURA_ATTACHMENT_PREVIEW_DIAGNOSTIC", JSON.stringify(attachmentState));
    } finally {
      await uploadSession.detach();
      fs.rmSync(uploadFixture, { force: true });
    }
    await page.locator("#attachment-preview").getByText(/research-notes.md/).waitFor();
    await page.locator("#objective-input").fill("Continue with the live local Agent");
    await page.locator("#send-objective").click();
    await page.locator(".message.agent .bubble").getByText("Live local Agent response").waitFor();
    assert.equal(mockAgentAuthorization, "Bearer browser-test-token", "Agent bearer token was not forwarded to the local bridge");
    const firstLiveChatPayload = structuredClone(mockAgentPayload);
    assert.match(firstLiveChatPayload.messages.at(-1).content, /research-notes.md/);
    assert.match(firstLiveChatPayload.messages.at(-1).content, /Key finding: the local Agent gateway accepts chat-completion requests/);
    await page.locator("#chat-runtime-status").getByText("Chat endpoint connected").waitFor();
    await page.locator('.sidebar nav [data-route="overview"]').click();
    await page.getByText("Chat endpoint connected", { exact: true }).waitFor();
    await page.locator('.sidebar nav [data-route="runs"]').click();
    await page.getByText("Run lifecycle API", { exact: true }).waitFor();
    await page.getByText("Not exposed", { exact: true }).first().waitFor();
    await page.locator('.sidebar nav [data-route="chat"]').click();
    assert.match(mockAgentPayload.messages.at(-1).content, /Continue with the live local Agent/);
    for (let i = 0; i < 21; i++) {
      const marker = "History turn " + i;
      const responsePromise = page.waitForResponse(response =>
        response.url().endsWith("/api/agent/v1/chat/completions") &&
        (response.request().postData() || "").includes(marker)
      );
      await page.locator("#objective-input").fill(marker);
      await page.locator("#send-objective").click();
      await responsePromise;
      await page.waitForFunction(expected => {
        const state = JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}");
        const conversation = (state.conversations || []).find(c => c.id === state.activeConversation);
        const messages = conversation?.messages || [];
        const userIndex = messages.findIndex(m => m.role === "user" && m.text === expected);
        return userIndex >= 0 && messages[userIndex + 1]?.role === "agent" &&
          messages[userIndex + 1]?.text === "Live local Agent response";
      }, marker);
    }
    assert.equal(mockAgentPayload.messages.length, 40, "Web chat must respect the Agent gateway's 40-message request limit");
    assert.equal(mockAgentPayload.messages.at(-1).content, "History turn 20");
    const lastSuccessfulPayload = mockAgentPayload;
    await page.locator("#objective-input").fill("x".repeat(50001));
    await page.locator("#send-objective").click();
    await page.getByText(/exceeds the Agent's 50,000-character limit/).waitFor();
    assert.equal(mockAgentPayload, lastSuccessfulPayload, "Oversized user message was sent to the Agent gateway");
    assert.equal(await page.locator("#attachment-preview").count(), 1);
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    await page.locator("#chat-attachment").setInputFiles({
      name: "diagram.png",
      mimeType: "image/png",
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47])
    });
    await page.getByText(/Only plain-text files are supported here/).waitFor();
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    await page.locator("#chat-attachment").setInputFiles({
      name: "too-large.txt",
      mimeType: "text/plain",
      buffer: Buffer.alloc(32769, "a")
    });
    await page.getByText("Text attachment limit is 32 KB per file.").waitFor();
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("browser-test-token"), "Gateway token was persisted after live chat");

    await page.locator('.sidebar nav [data-route="providers"]').click();
    assert.equal(await page.locator('a.provider-logo-link[href="https://openai.com/"]').count(), 1);
    assert.equal(await page.locator('a.provider-name-link[href="https://openai.com/"]').count(), 1);
    await page.locator('[data-config-provider="openai"]').click();
    await page.locator("#model-id").fill("gpt-4.1-mini");
    await page.locator("#model-label").fill("QA model");
    await page.locator("#base-url").fill("https://api.openai.com/v1?api_key=embedded-secret");
    await page.locator("#api-key").fill("sk-test-must-not-persist");
    await page.locator("#modal-save").click();
    await page.getByText(/Base URL must be an HTTP\(S\) endpoint without embedded credentials/).waitFor();
    assert.ok(await page.locator("#modal-backdrop").evaluate(el => el.classList.contains("open")));
    await page.locator("#base-url").fill("https://api.openai.com/v1");
    await page.locator("#modal-save").click();
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("sk-test-must-not-persist"), "API key leaked into browser storage");
    assert.ok(stored.includes("gpt-4.1-mini"), "Non-secret model metadata was not saved");
    await page.locator('.sidebar nav [data-route="chat"]').click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator('.page-head [data-action="delete-conversation"]').click();
    await page.getByText("No saved objectives").waitFor();
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(stored.conversations.length, 0, "Deleted conversation remained in local storage");

    await page.locator("#agent-connect").click();
    await page.locator("#new-objective-top").click();
    await page.locator("#objective-input").fill("Project-scoped conversation");
    await page.locator("#send-objective").click();
    await page.locator(".message.demo .bubble").getByText(/DEMO NOTICE/i).waitFor();
    const activeProjectId = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}").activeProject);
    assert.ok(activeProjectId && activeProjectId !== "personal");
    await page.locator('.sidebar nav [data-route="projects"]').click();
    await page.locator('[data-select-project="personal"]').click();
    await page.locator('.sidebar nav [data-route="chat"]').click();
    await page.getByText("No saved objectives").waitFor();
    assert.equal(await page.getByText("Project-scoped conversation", { exact: true }).count(), 0);
    await page.locator('.sidebar nav [data-route="projects"]').click();
    await page.locator('[data-select-project="' + activeProjectId + '"]').click();
    await page.locator('.sidebar nav [data-route="chat"]').click();
    const scopedThread = page.locator(".chat-thread").filter({ hasText: "Project-scoped conversation" });
    await scopedThread.waitFor({ state: "visible" });
    assert.equal(await scopedThread.count(), 1, "Project conversation should be listed exactly once in its own project");
  });

  await pass("workspace JSON export, restore and secret-field filtering", async () => {
    await page.locator('.sidebar nav [data-route="settings"]').click();
    await page.locator('[data-settings-tab="storage"]').click();
    const downloadPromise = page.waitForEvent("download");
    await page.locator('[data-action="export"]').click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    const exported = JSON.parse(fs.readFileSync(downloadPath, "utf8"));
    assert.equal(exported.format, "notx-web-workspace");
    assert.equal(exported.version, 1);
    assert.ok(exported.workspace && Array.isArray(exported.workspace.projects));

    const backup = {
      format: "notx-web-workspace",
      version: 1,
      exportedAt: new Date().toISOString(),
      workspace: {
        projects: [{ id: "restore-home", name: "Restored Workspace", description: "Imported from a backup.", createdAt: 1 }],
        activeProject: "restore-home",
        conversations: [{
          id: "restore-chat", title: "Restored conversation", createdAt: 2, projectId: "restore-home", preview: "Restored body",
          messages: [{ role: "user", text: "Restored body", time: 3 }]
        }],
        notes: [{ id: "restore-note", title: "Restored note", body: "Restored note body", updatedAt: 4, projectId: "restore-home" }],
        models: [{
          id: "restore-model", providerId: "openai", providerName: "OpenAI", label: "Restored model",
          modelId: "gpt-4.1-mini", baseUrl: "https://api.openai.com/v1?api_key=MUST_NOT_IMPORT_BASE_URL_SECRET", apiKey: "MUST_NOT_IMPORT_PROVIDER_KEY"
        }],
        permissions: { connectedApps: false, web: true, global: false, terminal: true },
        integrations: {
          telegram: { ownerId: "123", allowedUsers: "123,456", homeChat: "-100", botToken: "MUST_NOT_IMPORT_TELEGRAM_TOKEN" },
          discord: { ownerId: "789", allowedUsers: "789", homeChannel: "chan", token: "MUST_NOT_IMPORT_DISCORD_TOKEN" }
        },
        personality: "concise",
        setup: { provider: "openai", modelId: "gpt-4.1-mini" },
        onboardingComplete: true,
        unknownSecret: "MUST_NOT_IMPORT_UNKNOWN_SECRET"
      }
    };
    await page.locator('[data-action="import-workspace"]').click();
    await page.locator("#workspace-import-file").setInputFiles({
      name: "notx-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup))
    });
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#modal-save").click();
    await page.getByText("Restored Workspace", { exact: true }).waitFor();
    const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(restored.activeProject, "restore-home");
    assert.equal(restored.conversations[0].messages[0].text, "Restored body");
    assert.equal(restored.notes[0].body, "Restored note body");
    assert.equal(restored.models[0].modelId, "gpt-4.1-mini");
    assert.equal(restored.models[0].apiKey, undefined);
    assert.equal(restored.models[0].baseUrl, "", "Unsafe imported endpoint query was not removed");
    assert.equal(restored.integrations.telegram.botToken, undefined);
    assert.equal(restored.integrations.discord.token, undefined);
    const serialized = JSON.stringify(restored);
    assert.ok(!serialized.includes("MUST_NOT_IMPORT"));
    assert.equal(restored.unknownSecret, undefined);

    const badBackup = { format: "notx-web-workspace", version: 99, workspace: backup.workspace };
    await page.locator('.sidebar nav [data-route="settings"]').click();
    await page.locator('[data-settings-tab="storage"]').click();
    await page.locator('[data-action="import-workspace"]').click();
    await page.locator("#workspace-import-file").setInputFiles({
      name: "unsupported-version.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(badBackup))
    });
    await page.locator("#modal-save").click();
    await page.getByText(/Unsupported NotX Web backup version/).waitFor();
    const afterRejected = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(afterRejected.activeProject, "restore-home", "Unsupported backup changed the active workspace");
    await page.locator("[data-modal-close]").click();

    const duplicateBackup = {
      format: "notx-web-workspace", version: 1,
      workspace: { ...backup.workspace, projects: [
        { id: "duplicate", name: "First duplicate" },
        { id: "duplicate", name: "Second duplicate" }
      ] }
    };
    await page.locator('[data-action="import-workspace"]').click();
    await page.locator("#workspace-import-file").setInputFiles({
      name: "duplicate-ids.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(duplicateBackup))
    });
    await page.locator("#modal-save").click();
    await page.getByText(/duplicate resource IDs/).waitFor();
    const afterDuplicateRejected = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(afterDuplicateRejected.activeProject, "restore-home", "Duplicate-ID backup changed the workspace");
    await page.locator("[data-modal-close]").click();

    const tampered = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    tampered.apiKey = "LOCAL_STORAGE_INJECTED_API_KEY";
    tampered.integrations.telegram.botToken = "LOCAL_STORAGE_INJECTED_BOT_TOKEN";
    tampered.models[0].apiKey = "LOCAL_STORAGE_INJECTED_MODEL_KEY";
    tampered.models[0].baseUrl = "https://api.openai.com/v1?api_key=LOCAL_STORAGE_INJECTED_URL_KEY";
    await page.evaluate(value => localStorage.setItem("notx-web-workspace-v1", JSON.stringify(value)), tampered);
    await page.reload();
    const sanitized = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    const sanitizedText = JSON.stringify(sanitized);
    assert.ok(!sanitizedText.includes("LOCAL_STORAGE_INJECTED"));
    assert.equal(sanitized.apiKey, undefined);
    assert.equal(sanitized.integrations.telegram.botToken, undefined);
    assert.equal(sanitized.models[0].apiKey, undefined);
    assert.equal(sanitized.models[0].baseUrl, "");
  });

  await pass("mobile navigation, theme removal and safe settings", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#mobile-menu").click();
    assert.ok(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")));
    assert.equal(await page.locator("#mobile-menu").getAttribute("aria-expanded"), "true");
    await page.locator('.sidebar nav [data-route="settings"]').click();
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
    await page.locator('.sidebar nav [data-route="projects"]').click();
    assert.ok(!(await page.locator("#modal-backdrop").evaluate(el => el.classList.contains("open"))), "Skipped onboarding reopened on route change");
    await page.locator("#mobile-menu").click();
    await page.locator('.sidebar nav [data-route="settings"]').click();
    await page.locator('[data-settings-tab="storage"]').click();
    await page.locator('[data-action="restart-onboarding"]').click();
    await page.getByText("Welcome to NotX").waitFor();
    await page.locator("#modal-save").click();
    await page.locator("#setup-provider").waitFor();
    const restarted = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(restarted.onboardingComplete, false, "Restart setup did not reopen first-run state");
  });

  assert.deepEqual(pageErrors, [], "Browser page errors were reported: " + pageErrors.join("; "));
  console.log("All four browser smoke passes passed.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
