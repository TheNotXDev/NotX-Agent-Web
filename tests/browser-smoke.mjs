import { chromium as cdpClient } from "playwright-core";
import http from "node:http";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = path.join(root, "index.html");
let mockAgentAuthorization = null;
let mockAgentPayload = null;
let mockBrowserStatusAuthorization = null;
let mockBrowserStatusCalls = 0;
const mockRunId = "11111111-1111-4111-8111-111111111111";
const mockConversationId = "browser-agent-conversation";
const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, "http://127.0.0.1");
  const safe = requestUrl.pathname;
  if (safe === "/api/agent/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", agent: "NotX" }));
    return;
  }
  if (safe === "/api/agent/v1/browser/status" && req.method === "GET") {
    mockBrowserStatusAuthorization = req.headers.authorization || null;
    mockBrowserStatusCalls += 1;
    const ok = mockBrowserStatusAuthorization === "Bearer browser-test-token";
    res.writeHead(ok ? 200 : 401, { "Content-Type": "application/json" });
    res.end(JSON.stringify(ok ? {
      engine: "Obscura", version: "0.2.8", binary_verified: true,
      tools_enabled: true, access_mode: "custom", ready: true,
      approval_required_for: ["browser_click", "browser_fill", "browser_type", "browser_press_key"]
    } : { error: "unauthorized" }));
    return;
  }
  if (safe === "/api/agent/v1/runs" && req.method === "POST") {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", chunk => { raw += chunk; });
    req.on("end", () => {
      mockAgentAuthorization = req.headers.authorization || null;
      mockAgentPayload = JSON.parse(raw);
      const ok = mockAgentAuthorization === "Bearer browser-test-token";
      res.writeHead(ok ? 202 : 401, { "Content-Type": "application/json" });
      res.end(JSON.stringify(ok ? { run: { id: mockRunId, conversation_id: mockConversationId, project_id: mockAgentPayload.project_id, status: "queued" } } : { error: "unauthorized" }));
    });
    return;
  }
  if (safe === "/api/agent/v1/runs/" + mockRunId && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ run: { id: mockRunId, conversation_id: mockConversationId, status: "completed", objective: mockAgentPayload?.objective || "", result: "Live local Agent response", tool_steps: [], events: [] } }));
    return;
  }
  if (safe === "/api/agent/v1/runs" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ runs: mockAgentPayload ? [{ id: mockRunId, objective: mockAgentPayload.objective, status: "completed", created_at: new Date().toISOString() }] : [] }));
    return;
  }
  if (safe === "/api/agent/v1/approvals" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ approvals: [] }));
    return;
  }
  if (safe === "/api/agent/v1/emergency-stop" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ stopped: false }));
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
  const isHtml = requested.endsWith(".html");
  let body = fs.readFileSync(requested);
  const headers = { "Content-Type": isHtml ? "text/html; charset=utf-8" : "text/plain" };
  if (isHtml) {
    const nonce = randomBytes(18).toString("base64");
    body = Buffer.from(body.toString("utf8").replace("<script>", '<script nonce="' + nonce + '">'));
    headers["Content-Security-Policy"] =
      "default-src 'self'; img-src 'self' https://raw.githubusercontent.com; " +
      "script-src 'self' 'nonce-" + nonce + "'; style-src 'self' 'unsafe-inline'; " +
      "connect-src 'self'; form-action 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'";
  }
  res.writeHead(200, headers);
  res.end(body);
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

async function setInputFilesWithObscura(selector, name, contents) {
  const uploadFixture = path.join(root, "tests", name);
  fs.writeFileSync(uploadFixture, contents);
  const uploadSession = await page.context().newCDPSession(page);
  try {
    const document = await uploadSession.send("DOM.getDocument");
    const input = await uploadSession.send("DOM.querySelector", { nodeId: document.root.nodeId, selector });
    assert.ok(input.nodeId, "Obscura did not find file input " + selector);
    await uploadSession.send("DOM.setFileInputFiles", { files: [uploadFixture], nodeId: input.nodeId });
  } finally {
    await uploadSession.detach();
    fs.rmSync(uploadFixture, { force: true });
  }
}

async function completeOnboarding() {
  await page.locator("#launch-screen").waitFor({ state: "visible" });
  assert.equal(await page.getByRole("button", { name: /Explore System/i }).count(), 0);
  await page.locator("#launch-get-started").click();
  await page.getByText("Terms & privacy", { exact: true }).waitFor();
  assert.equal(await page.locator("#terms-next").isDisabled(), true, "Terms must block setup until accepted");
  await page.locator("#terms-accept").check();
  assert.equal(await page.locator("#terms-next").isEnabled(), true);
  await page.locator("#terms-next").click();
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

  // Existing installations from before the terms gate must accept the new terms once.
  await page.evaluate(() => {
    const legacy = JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}");
    delete legacy.termsAccepted;
    localStorage.setItem("notx-web-workspace-v1", JSON.stringify(legacy));
  });
  await page.reload();
  await page.locator("#launch-screen").waitFor({ state: "visible" });
  await page.locator("#launch-get-started").click();
  await page.getByText("Terms & privacy", { exact: true }).waitFor();
  assert.equal(await page.locator("#terms-next").isDisabled(), true);
  await page.locator("#terms-accept").check();
  await page.locator("#terms-next").click();
  await page.locator(".hero h2").waitFor();
  assert.equal(await page.locator("#modal-backdrop").evaluate(el => el.classList.contains("open")), false,
    "A legacy completed workspace should not be forced through onboarding again");
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
  assert.equal(migrated.onboardingComplete, true);
  assert.equal(migrated.termsAccepted, true);
  await page.reload();
  await page.locator(".hero h2").waitFor();
  assert.equal(await page.locator("#launch-screen").isHidden(), true,
    "A user who accepted the terms should not see the launch gate on every visit");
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
    await page.getByText("Gateway reachable. Agent history syncs when the connected Agent API supports it; the token remains in page memory.").waitFor();
    let stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("browser-test-token"), "Gateway token leaked into browser storage");

    await setInputFilesWithObscura("#chat-attachment", "research-notes.md", "Key finding: the local Agent gateway accepts chat-completion requests.");
    await page.locator("#attachment-preview").getByText(/research-notes.md/).waitFor();
    await page.locator("#objective-input").fill("Continue with the live local Agent");
    await page.locator("#send-objective").click();
    await page.locator(".message.agent .bubble").getByText("Live local Agent response").waitFor();
    assert.equal(mockAgentAuthorization, "Bearer browser-test-token", "Agent bearer token was not forwarded to the local bridge");
    const firstLiveObjectivePayload = structuredClone(mockAgentPayload);
    assert.match(firstLiveObjectivePayload.objective, /research-notes.md/);
    assert.match(firstLiveObjectivePayload.objective, /Key finding: the local Agent gateway accepts chat-completion requests/);
    const expectedProjectId = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}").activeProject);
    assert.equal(firstLiveObjectivePayload.project_id, expectedProjectId, "Objective must preserve the active project ID");
    await page.locator("#chat-runtime-status").getByText("Chat endpoint connected").waitFor();
    await page.locator('.sidebar nav [data-route="overview"]').click();
    await page.getByText("Chat endpoint connected", { exact: true }).waitFor();
    await page.locator('.sidebar nav [data-route="runs"]').click();
    await page.getByText("Objective run history", { exact: true }).waitFor();
    await page.getByText("Global Emergency STOP", { exact: true }).waitFor();
    await page.locator('.sidebar nav [data-route="integrations"]').click();
    await page.locator("#obscura-status").getByText("READY · OBSCURA 0.2.8").waitFor();
    assert.equal(mockBrowserStatusAuthorization, "Bearer browser-test-token", "Obscura readiness must use the authenticated Agent API");
    assert.ok(mockBrowserStatusCalls > 0, "Integrations did not query Agent-managed Obscura readiness");
    await page.getByText(/Custom web access profile/).waitFor();
    await page.locator('.sidebar nav [data-route="chat"]').click();
    assert.match(mockAgentPayload.objective, /Continue with the live local Agent/);
    for (let i = 0; i < 21; i++) {
      const marker = "History turn " + i;
      const responsePromise = page.waitForResponse(response =>
        response.url().endsWith("/api/agent/v1/runs")
      );
      await page.locator("#objective-input").fill(marker);
      await page.locator("#send-objective").click();
      await responsePromise;
      assert.equal(mockAgentPayload.objective, marker, "The local Agent bridge received the wrong objective text");
      await page.waitForFunction(expected => {
        const state = JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}");
        const conversation = (state.conversations || []).find(c => c.id === state.activeConversation);
        const messages = conversation?.messages || [];
        const userIndex = messages.findIndex(m => m.role === "user" && m.text === expected);
        return userIndex >= 0 && messages[userIndex + 1]?.role === "agent" &&
          messages[userIndex + 1]?.text === "Live local Agent response";
      }, marker);
    }
    assert.equal(mockAgentPayload.objective, "History turn 20");
    assert.equal(mockAgentPayload.conversation_id, mockConversationId, "The Agent conversation ID was not reused for follow-up turns");
    const lastSuccessfulPayload = mockAgentPayload;
    await page.locator("#objective-input").fill("x".repeat(50001));
    await page.locator("#send-objective").click();
    await page.getByText(/exceeds the Agent's 50,000-character limit/).waitFor();
    assert.equal(mockAgentPayload, lastSuccessfulPayload, "Oversized user message was sent to the Agent gateway");
    assert.equal(await page.locator("#attachment-preview").count(), 1);
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    await setInputFilesWithObscura("#chat-attachment", "diagram.png", Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    await page.getByText(/Only plain-text files are supported here/).waitFor();
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    await setInputFilesWithObscura("#chat-attachment", "too-large.txt", Buffer.alloc(32769, "a"));
    await page.getByText("Text attachment limit is 32 KB per file.").waitFor();
    assert.equal(await page.locator("#attachment-preview").isHidden(), true);
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("browser-test-token"), "Gateway token was persisted after live chat");

    await page.locator('.sidebar nav [data-route="providers"]').click();
    const openAiProviderLink = page.locator('a.provider-name-link[href="https://openai.com/"]');
    await openAiProviderLink.waitFor({ state: "visible" });
    assert.equal(await openAiProviderLink.count(), 1);
    await page.locator('[data-config-provider="openai"]').click();
    await page.locator("#model-id").fill("gpt-4.1-mini");
    await page.locator("#model-label").fill("QA model");
    await page.locator("#base-url").fill("https://api.openai.com/v1?api_key=embedded-secret");
    assert.equal(await page.locator("#api-key").count(), 0, "Provider forms must not collect credentials without a secure Agent endpoint");
    await page.locator("#modal-save").click();
    await page.getByText(/Base URL must be an HTTP\(S\) endpoint without embedded credentials/).waitFor();
    assert.ok(await page.locator("#modal-backdrop").evaluate(el => el.classList.contains("open")));
    await page.locator("#base-url").fill("https://api.openai.com/v1");
    await page.locator("#modal-save").click();
    stored = await page.evaluate(() => localStorage.getItem("notx-web-workspace-v1") || "");
    assert.ok(!stored.includes("sk-test-must-not-persist"), "API key leaked into browser storage");
    assert.ok(stored.includes("gpt-4.1-mini"), "Non-secret model metadata was not saved");
    await page.locator('.sidebar nav [data-route="chat"]').click();
    const conversationIdToDelete = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}").activeConversation
    );
    assert.ok(conversationIdToDelete, "Expected an active conversation before deleting it");
    await page.evaluate(() => { window.confirm = () => true; });
    await page.locator('.page-head [data-action="delete-conversation"]').click();
    await page.waitForFunction(id => {
      const state = JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}");
      return !(state.conversations || []).some(conversation => conversation.id === id);
    }, conversationIdToDelete);
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.ok(!stored.conversations.some(conversation => conversation.id === conversationIdToDelete),
      "Deleted conversation remained in local storage");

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
    assert.equal(await page.locator(".chat-thread").filter({ hasText: "Project-scoped conversation" }).count(), 0,
      "A project-scoped conversation leaked into the personal workspace");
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
    const exportedText = await page.evaluate(async () => {
      let capturedBlob = null;
      const createObjectURL = URL.createObjectURL;
      const anchorClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = blob => {
        capturedBlob = blob;
        return createObjectURL.call(URL, blob);
      };
      HTMLAnchorElement.prototype.click = function () {};
      try {
        document.querySelector('[data-action="export"]').click();
        if (!capturedBlob) throw new Error("Workspace export did not create a Blob");
        return await capturedBlob.text();
      } finally {
        URL.createObjectURL = createObjectURL;
        HTMLAnchorElement.prototype.click = anchorClick;
      }
    });
    const exported = JSON.parse(exportedText);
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
    await setInputFilesWithObscura("#workspace-import-file", "notx-backup.json", JSON.stringify(backup));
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
    await setInputFilesWithObscura("#workspace-import-file", "unsupported-version.json", JSON.stringify(badBackup));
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
    await setInputFilesWithObscura("#workspace-import-file", "duplicate-ids.json", JSON.stringify(duplicateBackup));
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
    // Obscura applies responsive media queries on navigation; reload after the viewport change.
    await page.reload();
    assert.equal(await page.evaluate(() => window.innerWidth), 390, "Obscura did not apply the requested mobile viewport");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("mobile-layout")), true,
      "The runtime viewport fallback did not enable mobile layout");
    await page.locator("#mobile-menu").waitFor({ state: "visible" });
    await page.locator("#mobile-menu").click();
    assert.ok(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")));
    assert.equal(await page.locator("#mobile-menu").getAttribute("aria-expanded"), "true");
    await page.locator('.sidebar nav [data-route="settings"]').click();
    assert.ok(!(await page.locator("#sidebar").evaluate(el => el.classList.contains("open"))));
    await page.locator('[data-settings-tab="permissions"]').click();
    assert.equal(await page.locator("[data-permission]").count(), 0, "Settings must not imply browser preferences control runtime permissions");
    await page.getByText(/These values are local onboarding preferences only/).waitFor();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("notx-web-workspace-v1") || "{}"));
    assert.equal(saved.permissions.web, true, "Requested onboarding defaults should remain saved without claiming enforcement");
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
