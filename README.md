# NotX Web

**You Set the Goal. I’ll Find My Path.**

NotX Web is the independent, local-first workspace for the NotX Agent ecosystem. It gives the operator one place to define objectives, organise projects, review knowledge, configure model providers and integrations, and inspect task state.

> **Current status: frontend prototype / offline demo.** A NotX Agent backend is not connected. Demo mode does not call an AI provider, execute tools, inspect attached files, or connect messaging bots.

## Run locally

Open index.html in a modern browser. The prototype has no build step or package installation.

## Product principles

- Objective-first, not a generic chatbot.
- Local-first operator control with visible permission boundaries.
- Honest offline/demo states; no fabricated model replies or task progress.
- Fixed graphite / crimson brand palette; no theme chooser.
- The user's original NotX mascot artwork is the brand identity. Do not redraw, replace, stylise, or animate it.
- No standalone X emblem and no Grok/xAI provider entry.
- Provider logos are brand assets; provider logo and name links open the provider's official website. Configure actions are separate.

## Frontend areas

Overview, objective chat, Projects, Knowledge, Runs, Providers, Integrations and Settings. Local demo state may be saved in browser storage. Browser storage is not encrypted and is not a production data vault.

## Security boundary

API keys and bot tokens are never saved to localStorage or sessionStorage and are never sent by this frontend. Configuration dialogs are local drafts only. Real provider inference, tool execution, secure secret storage, authenticated integrations, durable data, emergency stop and multi-device sync require a connected NotX Agent runtime.

## Project boundary

This repository is separate from TheNotXDev/NotX-Agent. Do not merge the frontend into the Agent repository. Integrate only through a separately reviewed, versioned local API contract.

## Development documents

- docs/IMPLEMENTATION_PLAN.md
- docs/ARCHITECTURE.md
- docs/DESIGN_SYSTEM.md
- docs/BACKEND_API_CONTRACT.md
- docs/ASSET_PROVENANCE.md
- VERIFICATION.md

Run static checks with Node.js 22 or later:

    node tests/static-check.mjs

## Licensing

NotX Web source and NotX mascot assets are not granted a public reuse licence by this repository. AI provider marks remain the property of their respective owners. Third-party icon assets are documented in the asset provenance file.
