import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.ok(html.includes("<!doctype html>") || html.includes("<!DOCTYPE html>"), "HTML doctype missing");
assert.ok(!/Grok|xAI/i.test(html), "Disallowed provider reference found");
assert.ok(!/theme chooser|theme picker|data-theme-picker|Theme preference/i.test(html), "Theme chooser must not be present");
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|axios\./i.test(html), "Frontend must not make provider/network requests in demo mode");
assert.ok(html.includes("notx-readme-banner.webp"), "Original mascot brand asset missing");
assert.ok(html.includes("Agent Offline") && html.includes("DEMO NOTICE"), "Offline/demo disclosure missing");
assert.ok(html.includes("provider-logo-link") && html.includes("provider-name-link"), "Provider brand links missing");
assert.ok(!/localStorage\.setItem\([^,]*(api.?key|bot.?token|secret)/i.test(html), "Possible secret persistence found");

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(Boolean);
assert.ok(scripts.length > 0, "No inline application script found");
for (const script of scripts) new vm.Script(script, { filename: "inline-app.js" });
console.log("Static checks passed.");
