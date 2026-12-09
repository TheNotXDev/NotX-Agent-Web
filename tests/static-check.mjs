import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.ok(html.includes("<!doctype html>") || html.includes("<!DOCTYPE html>"), "HTML doctype missing");
assert.ok(!/Grok|xAI/i.test(html), "Disallowed provider reference found");
assert.ok(!/theme chooser|theme picker|data-theme-picker|Theme preference/i.test(html), "Theme chooser must not be present");
const fetchTargets = [...html.matchAll(/\bfetch\s*\(\s*["']([^"']+)["']/g)].map(match => match[1]);
assert.ok(fetchTargets.length >= 2, "Local Agent bridge fetches are missing");
assert.ok(fetchTargets.every(target => target === "/api/agent" || target === "/api/agent/health" || target === "/api/agent/v1/chat/completions" || target === "/api/agent/v1/objectives" || target === "/api/agent/v1/conversations?project_id=" || target === "/api/agent/v1/conversations/" || target === "/api/agent/v1/runs?project_id=" || target === "/api/agent/v1/runs" || target === "/api/agent/v1/runs/" || target === "/api/agent/v1/approvals?run_id=" || target === "/api/agent/v1/approvals/" || target === "/api/agent/v1/emergency-stop" || target === "/api/agent/v1/browser/status" || target === "/api/browser/status"), "Frontend fetch must be limited to same-origin Agent and Obscura status routes");
assert.ok(!/XMLHttpRequest|axios\./i.test(html), "Unexpected alternate network client found");
assert.ok(html.includes("notx-readme-banner.webp"), "Original mascot brand asset missing");
assert.ok(html.includes("Agent Offline") && html.includes("DEMO NOTICE"), "Offline/demo disclosure missing");
assert.ok(html.includes("provider-name-link"), "Provider official-site name links missing");
assert.ok(!html.includes("provider-logo-link") && !html.toLowerCase().includes("lobehub") && !html.includes("raw.githubusercontent.com/lobehub/"), "Unverified third-party provider logo feed found");
assert.ok(html.includes("Obscura Browser") && html.includes('agentApiRequest("/v1/browser/status")') && html.includes("scripts/install_obscura.py"), "Authenticated Agent Obscura readiness/installer integration missing");
assert.ok(html.includes("data.binary_verified") && html.includes("data.ready") && html.includes("BROWSER ACCESS DISABLED"), "Obscura binary verification and Agent access status must be displayed separately");
assert.ok(html.includes("notx acc --allow-tool web") && html.includes("gateway --show-token"), "Agent browser permission and explicit token retrieval instructions missing");
assert.ok(html.includes("function syncViewportClasses()") && html.includes('classList.toggle("mobile-layout"') && html.includes(".mobile-layout .mobile-menu{display:grid}"), "Runtime viewport fallback for mobile navigation is missing");
assert.ok(html.includes('menu.style.setProperty("display","grid","important")') && html.includes('menu.style.setProperty("visibility","visible","important")'), "Mobile menu must be explicitly exposed by the runtime viewport fallback");
assert.ok(!html.includes("OBSCURA CDP RESPONDING"), "Obscura status must not overstate process identity");
assert.ok(!html.includes('alt="Original NotX mascot artwork"') && !html.includes('alt="Original NotX mascot assistant avatar"'), "Remote mascot imagery must not be misrepresented as the exact owner-supplied originals");
assert.ok(!/localStorage\.setItem\([^,]*(api.?key|bot.?token|secret)/i.test(html), "Possible secret persistence found");

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(Boolean);
assert.ok(scripts.length > 0, "No inline application script found");
for (const script of scripts) new vm.Script(script, { filename: "inline-app.js" });
console.log("Static checks passed.");
