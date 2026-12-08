# NotX Web

**You Set the Goal. I’ll Find My Path.**

NotX Web is the independent, local-first workspace for the NotX Agent ecosystem. It provides one place to define objectives, organise projects, review knowledge, configure model providers and integrations, and inspect task state.

> **Current status: frontend prototype / offline demo.** A NotX Agent backend is not connected. Demo mode does not call an AI provider, execute tools, inspect attached files, or connect messaging bots.

## Run locally

Open index.html in a modern browser. The prototype has no build step for everyday use.

## Product principles

- Objective-first, not a generic chatbot.
- Local-first operator control with visible permission boundaries.
- Honest offline/demo states; no fabricated model replies or task progress.
- Fixed graphite / crimson brand palette; no theme chooser.
- The owner's original NotX mascot artwork is the brand identity. Do not redraw, replace, stylise or animate it.
- No standalone X emblem and no Grok/xAI provider entry.
- Provider logos and names link to official provider websites; Configure is a separate action.

## Frontend areas

Overview, objective chat, Projects, Knowledge, Runs, Providers, Integrations and Settings. Local demo state may be saved in browser storage. Browser storage is not encrypted and is not a production data vault.

## Security boundary

API keys and bot tokens are never saved to localStorage or sessionStorage and are never sent by this frontend. Configuration dialogs are local drafts only. Real provider inference, tool execution, secure secret storage, authenticated integrations, durable data, emergency stop and multi-device sync require a connected NotX Agent runtime.

## Project boundary

This repository is separate from TheNotXDev/NotX-Agent. Do not merge the frontend into the Agent repository. Integrate only through a separately reviewed, versioned local API contract.

## Development docs

- docs/IMPLEMENTATION_PLAN.md
- docs/ARCHITECTURE.md
- docs/DESIGN_SYSTEM.md
- docs/BACKEND_API_CONTRACT.md
- docs/ASSET_PROVENANCE.md
- VERIFICATION.md

## Checks

Static source check:

    node tests/static-check.mjs

Full three-pass Chromium browser smoke suite (requires Node.js 22+ and npm):

    npm install --no-save playwright
    npx playwright install --with-deps chromium
    node tests/browser-smoke.mjs

GitHub Actions runs both checks on feature-branch pushes and pull requests.

## Asset and licensing notes

The NotX mascot artwork is owner-provided project material and is not granted a public reuse licence by this repository. AI provider marks remain the property of their respective owners. Third-party icon assets are documented in docs/ASSET_PROVENANCE.md.
