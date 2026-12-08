# NotX Web

**You Set the Goal. I’ll Find My Path.**

NotX Web is the independent, local-first workspace for the NotX Agent ecosystem.

> Current status: local frontend + Agent gateway bridge. Live model responses require the separate NotX Agent runtime, a configured model and its authenticated localhost gateway.

## Run with NotX Agent

1. Configure a provider/model in the separate NotX Agent install by running notx model.
2. Start the authenticated Agent API in one terminal:

       notx gateway --host 127.0.0.1 --port 8765

   Keep the bearer token printed by the Agent private.
3. In another terminal, from this repository, run:

       python server.py

4. Open http://127.0.0.1:8787, choose Connect Agent, and paste the bearer token.

The token exists only in the current page's memory. Refreshing the page clears it and requires reconnecting. The Web bridge binds to loopback, serves only the app and assets, and forwards only health and chat-completion requests to 127.0.0.1 at the configured Agent port. It never writes the bearer token to disk or logs it.

Change the Agent port with python server.py --agent-port 8765 (default 8765). Change the Web port with python server.py --port 8787 (default 8787). Public/LAN binding is intentionally rejected.

## Run frontend-only

Open index.html directly to review offline/demo UI. It cannot connect to the Agent from file://; use python server.py for the local bridge.

## First-run onboarding

The first visit opens a six-stage setup flow: Welcome, Model preference, Permissions, Personality, Review and Complete. Use Back/Continue to move through stages; progress and non-secret preferences are saved locally so the flow can resume after a page refresh. Skip for now dismisses the wizard for the current page session. Restart it at Settings → Storage → Restart first-run setup.

Onboarding records a preferred provider/model ID and intended permission preferences only. It does not request API keys, connect a provider, or grant Agent permissions. Configure provider credentials in the separate NotX Agent CLI (notx model); the Agent runtime remains the authority for actual access and approvals. Global access defaults off. No theme chooser is included.

## Product principles

- Objective-first, not a generic chatbot.
- Local-first operator control with visible permission boundaries.
- Fixed graphite / crimson brand palette; no theme chooser.
- The owner's original NotX mascot artwork is the brand identity. Do not redraw, replace, stylise or animate it.
- No standalone X emblem and no Grok/xAI provider entry.
- Provider logos and names link to official provider websites; Configure is separate.
- No fabricated tool execution, approvals or run status.

## Security boundary

The Agent remains a separate runtime and owns provider credentials, tool permissions, emergency stop and execution. NotX Web never receives the provider key. The user pastes only the Agent gateway bearer token into the page; it is held in memory and forwarded through the local same-origin bridge. It is not stored in localStorage/sessionStorage or written to server logs. The bridge only targets loopback and two allow-listed paths. Do not expose it publicly.

The local demo workspace uses browser storage for non-secret project/conversation/knowledge records. Browser storage is not encrypted and is not a production data vault.

## Frontend areas

Overview, objective chat, Projects, Knowledge, Runs, Providers, Integrations and Settings. Projects/knowledge/chat records are local to this browser prototype. Runs and real integrations require Agent endpoints not yet exposed by the current Agent gateway.

## Development docs

- docs/IMPLEMENTATION_PLAN.md
- docs/ARCHITECTURE.md
- docs/DESIGN_SYSTEM.md
- docs/BACKEND_API_CONTRACT.md
- docs/ASSET_PROVENANCE.md
- VERIFICATION.md

## Checks

    node tests/static-check.mjs
    python -m unittest discover -s tests -p "test_server.py" -v
    npm install --no-save playwright
    npx playwright install --with-deps chromium
    node tests/browser-smoke.mjs

GitHub Actions runs static, bridge and browser checks on feature-branch pushes and pull requests.
