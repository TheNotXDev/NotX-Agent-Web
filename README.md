# NotX Web

**You Set the Goal. I’ll Find My Path.**

NotX Web is the independent, local-first workspace for the NotX Agent ecosystem.

> **Integration status:** The published NotX Agent `main` branch still exposes health and synchronous chat-completions only. Agent PR #17 is a separate, unmerged V1 candidate that adds authenticated asynchronous objective runs, persistent run/event history, approvals, cancellation and Emergency STOP routes. NotX Web contains the matching client and local bridge, with a truthful fallback to model chat on older gateways. Do not treat PR #17 capabilities as available in Agent `main` until its PR and V1 base chain are reviewed and merged.

## Run with NotX Agent

1. Configure a provider/model in the separate NotX Agent install:

       notx model

2. Start the authenticated Agent API in one terminal:

       notx gateway --host 127.0.0.1 --port 8765

   Normal gateway startup does not print the bearer token. In a trusted local terminal, retrieve it only when you need to connect the Web UI:

       notx gateway --show-token

   Copy the displayed token into the Web UI and keep it private.
3. Install the pinned Obscura browser engine:

       python scripts/install_obscura.py

   The installer selects a published OS/CPU archive, verifies SHA-256, and installs under `~/.notx/engines/obscura/0.2.8` (or the Windows home directory). Agent PR #17's candidate launches its own Obscura stdio MCP process for each browser-enabled objective; you do not need to start a separate browser process for that integration. The published Agent `main` branch does not yet contain this dispatch until PR #17 and its V1 base chain are reviewed and merged. Android/Termux is intentionally rejected because v0.2.8 publishes no Android archive.
4. (Optional diagnostics only) Start Obscura's CDP server manually using the absolute command printed by the installer, for example:

       ~/.notx/engines/obscura/0.2.8/obscura serve --port 9222

   This separate CDP status check is not required for the Agent's stdio MCP browser integration.

5. In another terminal, from this repository, run:

       python server.py

   Or use `sh start.sh` on Linux/macOS/Termux, or `start.bat` on Windows.
6. Open `http://127.0.0.1:8787`, choose **Connect Agent**, and paste the bearer token.

The token exists only in the current page's memory. Refreshing the page clears it and requires reconnecting. The Web bridge binds to loopback, checks Host/Origin, serves only the app and approved assets, and forwards only explicitly allow-listed conversation, objective/run, approval, cancellation, Emergency STOP, health and Obscura status requests to the configured local Agent. It never writes the bearer token to disk or logs it.

Change the Agent port with `python server.py --agent-port 8765` (default 8765) and the Web port with `python server.py --port 8787` (default 8787). The optional `--browser-port 9222` setting remains only for the separate legacy CDP diagnostics route; it is not used to determine Agent-managed browser readiness. Set `NOTX_OBSCURA_PATH` to a non-default Obscura binary path for local diagnostics/install checks. Public/LAN binding is intentionally rejected.

## Platform notes

- **Windows:** run `start.bat` (Python 3 required).
- **macOS / Linux:** run `sh start.sh` (Python 3 required).
- **Android / Termux:** install Python with `pkg install python`, clone/download this repository, run `sh start.sh`, then open `http://127.0.0.1:8787` in the phone browser. The NotX Agent gateway must also be running on the same device for this loopback bridge.
- **Real-device status:** CI checks Windows, macOS and Linux. Android/Termux has not yet been verified on a physical device.

## First-run onboarding

The first visit opens a branded NotX launch screen with a single nine-second halo reveal, then a Terms & privacy gate. Setup remains locked until the user checks “I Accept”. The six-stage setup flow is Welcome, Model preference, Permissions, Personality, Review and Complete. Use Back/Continue to move through stages; progress and non-secret preferences are saved locally so the flow can resume after a page refresh. The mascot artwork remains static and reduced-motion preferences disable the halo animation. Skip for now dismisses the wizard for the current page session. Restart it at Settings → Storage → Restart first-run setup.

Onboarding records a preferred provider/model ID and intended permission preferences only. It does not request API keys, connect a provider, or grant Agent permissions. Configure provider credentials in the separate NotX Agent CLI (`notx model`); the Agent runtime remains the authority for actual access and approvals. Global access defaults off. No theme chooser is included.

## Frontend features and limits

- Overview, objective chat, Projects, Knowledge, Runs, Providers, Integrations and Settings.
- Local Projects, conversations and knowledge notes support create/edit/delete/search as applicable. Chat conversations can be deleted explicitly; deleting a project also removes its local conversations and notes.
- Export a versioned NotX Web JSON backup and restore it later. Restore validates the schema, version, size, record limits and project IDs; unknown fields, API keys, bot tokens and unsafe provider URLs are discarded.
- Chat supports plain-text, Markdown, JSON, CSV, YAML, log and source-text attachments up to 32 KB. File text is included in the submitted user message. Images and PDFs are not accepted because the Agent gateway has no file-attachment endpoint.
- With Agent PR #17's candidate gateway, objectives are submitted asynchronously, then real Agent run states/events and per-run tool outcomes are polled. Pending approval decisions, per-run cancellation and the global Emergency STOP are sent to authenticated Agent routes. Cancellation is cooperative at runtime checkpoints; the UI does not fabricate a completed state.
- That candidate can also use Obscura v0.2.8 through local stdio MCP. Browser tools require the explicit Custom `web` grant or Full access; Standard access does not expose browser tools, and click/fill/type/key actions require high-risk approval. These controls are not part of Agent `main` until the draft PR and its base chain are reviewed and merged.
- With Agent `main` or another older gateway, Web falls back to its older objective/chat path. That fallback is not the PR #17 run/event API and must not be described as registered-tool execution if the Agent responds through model chat only.
- Chat requests are limited to the Agent gateway's maximum of 40 messages and 50,000 characters per user message; older history is trimmed before sending.
- Provider names link to official websites; provider logo images are omitted until exact official-source provenance is verified. Configure saves non-secret local model metadata only. Use `notx model` to configure the actual Agent provider.
- Obscura (selected source project: https://github.com/typerobot/obscura) is the selected headless browser engine for Agent automation. Its project README directs users to the published v0.2.8 binary release endpoint documented in docs/OBSCURA.md. With Agent PR #17's candidate gateway, the Integrations screen calls the authenticated `GET /v1/browser/status` route and separately reports binary verification and whether the current Agent access profile exposes browser tools. The Agent launches a per-objective stdio MCP session only when a browser tool is invoked; a separate CDP diagnostics server is not required. Older Agent builds are clearly reported as not exposing managed browser readiness.
- Telegram/Discord screens save local non-secret drafts only. WhatsApp is planned. No bot connection is made.
- Runs displays live run history and control states only when the connected Agent exposes the PR #17 candidate endpoints. Older Agent builds are labelled as unsupported for those run controls.

## Security and data boundaries

The Agent remains a separate runtime and owns provider credentials, access policy and emergency stop. NotX Web never receives the provider key. The user pastes only the Agent gateway bearer token into the page; it is held in memory and forwarded through the local same-origin bridge. It is not stored in localStorage/sessionStorage or written to server logs. The bridge checks the loopback Host and same-origin browser requests, serves a restrictive Content Security Policy (same-origin scripts/network, image-only allowance for the current mascot host, no objects/framing/external form posts), and only targets allow-listed Agent routes. Do not expose it publicly.

The local prototype stores projects, conversations, notes, model metadata and text attachment content in browser localStorage. Startup and save operations revalidate the allow-listed workspace schema; unknown fields, provider keys, bot tokens and unsafe base URLs are discarded. Provider base URLs containing userinfo, query strings or fragments are rejected. **The stored workspace data is still not encrypted at rest. Do not store highly sensitive content in this prototype.** Local browser storage is not a secure vault or durable database. Exported JSON backups are also plaintext and must be kept private.

## Development docs

- docs/IMPLEMENTATION_PLAN.md
- docs/ARCHITECTURE.md
- docs/DESIGN_SYSTEM.md
- docs/BACKEND_API_CONTRACT.md
- docs/ASSET_PROVENANCE.md
- docs/OBSCURA.md
- docs/ACCEPTANCE_CHECKLIST.md
- VERIFICATION.md

## Checks

    node tests/static-check.mjs
    python -m unittest discover -s tests -p "test_*.py" -v
    python scripts/install_obscura.py --help
    sh -n start.sh
    sh start.sh --help
    npm install --no-save playwright-core
    # Install the pinned Obscura v0.2.8 binary for your OS/CPU and run:
    obscura serve --port 9222
    node tests/browser-smoke.mjs

GitHub Actions downloads the pinned Linux x86_64 Obscura v0.2.8 release, verifies its SHA-256 digest, starts its loopback CDP server, and runs browser smoke tests through the Playwright CDP client. No Chromium binary is installed or launched. Bridge/launcher tests run on Ubuntu, Windows and macOS. The user-facing NotX Web page remains compatible with ordinary browsers; Obscura is a separate agent-side headless engine. The private-network exception is used only in CI to reach its local mock page, not in the standard startup command.

## Asset and licensing notes

The NotX mascot artwork is owner-provided project material and is not granted a public reuse licence by this repository. The current launch banner URL points to the separate NotX Agent repository and has not been proven byte-identical to the originals in the Web Project Pack; the original local mascot assets are inventoried in docs/ASSET_PROVENANCE.md but not yet bundled into this repository. AI provider marks remain the property of their respective owners. Provider marks are text-only until official logo provenance is verified; no third-party provider-logo feed is used.
