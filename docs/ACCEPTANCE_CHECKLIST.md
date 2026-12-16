> Historical web prototype documentation. For the standalone Node runtime, use [README](../README.md) and [release review](RELEASE_REVIEW.md).

# NotX Web — acceptance status

This checklist is derived from the owner-provided NotX Web Project Pack. A checked item means the current working branch has implementation or automated evidence for the stated scope; it does not imply full production acceptance. The latest recorded exact-head CI result is run #87, commit `3dc4eb056d27c599b5d8e15435dfd0b9c6eb2d51` (5/5 jobs passing). It covers static checks, Obscura browser smoke and Python bridge/installer tests on Ubuntu, Windows and macOS.

## Branding and design

- [ ] Exact owner-supplied mascot banner and portrait are bundled byte-for-byte in the Web repository and used locally. Their original WebP bytes and SHA-256 values are verified from the uploaded Project Pack and recorded in `docs/ASSET_PROVENANCE.md`; the current launch banner is still fetched from the separate Agent repository, so the local asset import is still outstanding.
- [ ] No standalone X logo/emblem anywhere in the UI. X-shaped details embedded in the owner-supplied mascot artwork are allowed and remain untouched.
- [x] No invented/approximate provider logos; provider names link to official sites while verified local logo assets are pending.
- [x] Dark/charcoal base, controlled red accent and readable hierarchy are implemented in the current workspace.
- [x] No mascot frame animation or generated mascot poses are used in this implementation slice.
- [x] Responsive desktop/tablet/mobile viewport smoke checks run in the Obscura browser suite.
- [ ] Keyboard-only, screen-reader, contrast and reduced-motion behavior have not received a separate manual accessibility audit.

## Navigation and workspace

- [x] Overview, Chat, Projects, Knowledge, Runs, Providers, Integrations and Settings routes resolve in the current Web shell.
- [x] Core empty/populated/offline/runtime-unavailable states are represented without claiming unavailable Agent features are live.
- [x] Objective chat input validates empty and oversized content and reports bridge/API errors.
- [x] Current project scope is represented in the local workspace and project-scoped conversation browser checks.
- [ ] A true runtime-generated objective plan and objective/run identifier cannot be displayed because the current Agent API does not provide an objective endpoint.

## Agent execution

- [ ] Plan comes from the runtime, not fabricated UI text. The current Agent gateway exposes model chat only.
- [ ] Approval prompts include action, target and permission scope. No approval endpoint is exposed by the current Agent gateway.
- [ ] Run progress and tool events are backend-driven. No run event/history endpoint is exposed.
- [ ] Emergency Stop reaches runtime and acknowledgement is shown. No Web command/acknowledgement endpoint is exposed.
- [ ] Completed, failed and cancelled run states cannot be verified because no objective/run lifecycle contract is exposed.

## Conversations and files

- [x] Current chat continuation forwards conversation history through the authenticated local Agent chat-completions bridge.
- [x] Local conversation search and project-scope isolation checks are automated for the current browser workspace.
- [ ] Attachments are currently plain-text only (32 KB limit) and stored in browser workspace state; safe backend file references and binary/PDF/image support are not implemented.
- [x] Workspace JSON export/import is covered by browser tests, including invalid schema/version and duplicate-ID rejection.
- [ ] Exported JSON is plaintext. It is not encrypted and should not be treated as a secure backup/vault.
- [ ] Deletion removes the selected local conversation record, but backend attachments, indexes, cached summaries and derived memory do not exist as an integrated Agent deletion contract in the current API. Full deletion acceptance remains pending.

## Provider and integration settings

- [x] The displayed provider catalogue uses provider names and official-site links; unverified third-party logo feeds were removed.
- [x] Model ID and optional base URL are validated before saving non-secret model preferences.
- [x] Provider API-key and Telegram/Discord bot-token fields were removed from Web forms; secrets are not collected or stored by the Web UI.
- [ ] Real provider connection verification and local-model readiness checks require Agent provider configuration/verification endpoints.
- [ ] Telegram/Discord state is non-secret local draft metadata only; no live adapter connection is exposed by the current Agent API.
- [x] WhatsApp remains labelled planned/unavailable and is not shown as connected.

## Security, privacy and reliability

- [ ] Local-only mode has not been verified to block all remote provider requests. Remote inference requires sending the prompt/context needed by the selected provider.
- [x] Remote provider data transfer is disclosed in the launch/privacy text.
- [ ] Local browser workspace storage, text attachments and JSON exports are plaintext; no encryption-at-rest or E2E encryption claim is made.
- [x] The Python Web bridge binds to loopback, restricts routes, validates origin/host boundaries, bounds request sizes/timeouts and keeps the Agent bearer token in page memory only.
- [x] The local Web server sends a restrictive Content-Security-Policy and anti-framing/content-sniffing headers; external connections are not allowed by the page policy.
- [x] Obscura CDP status checks use a loopback endpoint and do not automatically start or expose the browser engine.
- [ ] Independent security review, malicious-input/XSS assessment and secret-store threat-model review remain outstanding.
- [x] Obscura v0.2.8 smoke tests run without installing or launching Chromium. The Playwright package is only a CDP client.
- [x] The pinned Obscura installer verifies SHA-256, rejects unsafe archive paths/symlinks, refuses overwriting an existing install, and explicitly rejects Android/Termux due to no official v0.2.8 Android archive.
- [ ] Physical Android/Termux validation and native Obscura runtime checks on Windows/macOS have not been completed.
- [ ] Backup encryption, restore recovery, and storage corruption/recovery acceptance remain outstanding.

## Production gate

The working branch currently passes its static, Obscura browser-smoke and cross-platform Python bridge CI matrix. It is not production-complete. Production acceptance remains blocked by Agent objective/tool/run/approval/stop APIs, durable encrypted local storage and key management, exact local owner mascot asset import, live provider verification, real messaging adapters, manual accessibility/security reviews, and physical Android/Termux validation. Do not mark this checklist complete based only on CI.


## Current integration addendum — 2026-12-09

This section supersedes the earlier Agent-integration checkboxes above where those earlier notes say that no run API or PR exists. It does **not** override production blockers.

### Web branch evidence

- [x] Web frontend submits asynchronous objectives to the candidate `POST /v1/runs` API and keeps backward compatibility with older gateway routes.
- [x] Web UI polls Agent-persisted run state and ordered events and displays run result/tool-step state.
- [x] Web UI requests pending approvals and sends authenticated approve/deny decisions.
- [x] Web UI sends per-run cancellation requests and reports the Agent's response; runtime cancellation remains cooperative at safe checkpoints.
- [x] Web UI can read and activate the Agent's global Emergency STOP latch; it does not offer a Web resume action.
- [x] Local Python bridge allows only the specific loopback/same-origin conversation, run, approval, cancellation and STOP routes.
- [x] Obscura browser smoke, static checks and Ubuntu/Windows/macOS bridge/launcher matrix passed 5/5 on exact Web commit `f79c277b98a02f27a6c12dc541b9d969a0a5d03f` — [Actions run #208](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48253613895).

### Agent candidate evidence — not yet accepted for release

- [x] Separate Agent implementation is available in Draft PR #17, branch `feature/web-local-api-v1`, based on the V1 integration candidate.
- [x] Candidate includes persistent run records/events, approvals, cancellation, STOP routes, startup interrupted-run recovery, and protection against deleting a conversation during active execution.
- [ ] Latest exact-head Agent test/package matrix is not yet green/verified. Keep Agent PR #17 in Draft until its complete current-head test matrix passes and the V1 base PR chain is reviewed.
- [ ] These routes are not part of the current Agent `main` branch until the candidate is reviewed and merged. Do not report them as available from the published Agent main release.

### Production blockers remain open

- [ ] Actual Obscura browser-tool dispatch through the Agent tool registry, including real page actions under the Agent permission/approval system.
- [ ] Encrypted durable browser conversation cache and encrypted exports/key management.
- [ ] Bundle the two exact owner-provided mascot WebP originals byte-for-byte; remove the remote banner dependency. The source filenames end in PNG but their byte format is WebP. No generated substitutes or unverified embedded pose candidates are accepted.
- [ ] Official-source provider logo assets and offline packaging.
- [ ] Live provider connectivity verification and Agent-side credential UX.
- [ ] Live Telegram/Discord/WhatsApp adapters.
- [ ] Unified `notx start` entry point and cross-platform installation acceptance.
- [ ] Physical Android/Termux run, native Obscura checks on non-Linux supported platforms, live-provider tests, and independent accessibility/security review.

The project is **not production-complete**. Passing Web CI proves only the automated scope listed above. It does not certify Agent PR #17, encryption, actual browser automation, live integrations, or physical-device acceptance.


## Agent-managed Obscura readiness — 2026-12-09

This section supersedes the earlier CDP-only readiness and "browser dispatch not implemented" statements above. Historical notes remain as dated records of earlier implementation states.

### Implemented

- [x] Agent candidate starts Obscura v0.2.8 as an isolated stdio MCP process only when a browser-enabled objective invokes a browser tool.
- [x] Standard access does not expose browser tools. Custom `web` grant or Full access is required; browser mutations still require high-risk approval.
- [x] Authenticated Agent `GET /v1/browser/status` reports the verified engine and permission-gated tool availability separately. It does not start Obscura or expose local paths.
- [x] Web's same-origin bridge allowlists and forwards `GET /v1/browser/status`.
- [x] Integrations queries Agent readiness rather than treating a local CDP port response as proof of browser readiness.
- [x] Obscura browser smoke asserts that the UI uses the authenticated Agent readiness endpoint.

### Exact verification status

- [x] Agent run [#729](https://github.com/TheNotXDev/NotX-Agent/actions/runs/48257030705) passed 10/10 on `1eb3b1ea438f39ce687206d8b6307800ed25853e`, including package, live Linux Obscura MCP smoke and Ubuntu/Windows/macOS Python tests.
- [ ] Agent browser-readiness route, gateway authentication test and final API documentation are newer commits. Exact-head run #732 is queued and must pass before the newest Agent head is marked CI-verified.
- [ ] Web exact-head run #239 is still in progress for the newest readiness client, bridge and browser-smoke assertions. All five jobs must pass before the newest Web head is marked CI-verified.

### Release blockers

- [ ] Agent PR #17 and the V1 candidate base chain are unmerged. Current Agent `main` does not expose the draft run/approval/cancel/STOP/browser-readiness APIs.
- [ ] Encrypted durable browser storage and encrypted workspace backups, key management and a threat model.
- [ ] Bundle both exact owner-provided mascot WebP originals byte-for-byte and remove the remote banner dependency.
- [ ] Verify official provider logos, live provider connection checks and secure Agent-side provider setup.
- [ ] Implement and verify live messaging adapters; current Telegram/Discord drafts and planned WhatsApp are not live connections.
- [ ] Unified `notx start` command and cross-platform installation acceptance.
- [ ] Physical Android/Termux, native Obscura runtime on supported non-Linux platforms, live-provider/device tests, independent security review and accessibility acceptance.

NotX Web is not production-complete. CI is not a substitute for the operator/device acceptance above.
