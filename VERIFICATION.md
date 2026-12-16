> **Historical verification log:** The older Python-bridge entries below describe earlier development snapshots, not the standalone Node application. For current implementation and acceptance, see [PROGRESS.md](PROGRESS.md) and [docs/RELEASE_REVIEW.md](docs/RELEASE_REVIEW.md).

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:724a46112607111c08cdb7c8b2402aa88fa1de613d95c08de2d2aad37b00b9c4 -->

# Verification Log

## Current acceptance — December 13, 2026

- [x] Local Agent banner and same-origin image policy, bridge tests, pinned Obscura Linux UI smoke, passphrase format interoperability and tamper rejection.
- [x] Linux installed `notx start --web DIR`, gateway health, authenticated live local model check, cancellation and STOP. Preview: focus on terms, modal keyboard wrap, Escape, protected reload and wrong-password rejection.
- [ ] Two exact Project Pack originals, native non-Linux operator sessions, hosted approval, screen reader assessment and independent security sign-off. See [threat model](docs/LOCAL_PROTECTION.md).

## Historical checks (superseded where they differ from the current list)

All entries below describe earlier snapshots, including their then-current remote banner, plaintext-only storage and separate launchers.

<!-- /coderabbit-ai-generated:v1 -->

## Repository baseline and change control

- [x] Located the existing TheNotXDev/NotX-Agent-Web repository.
- [x] Confirmed it is separate from TheNotXDev/NotX-Agent.
- [x] Original main contained only a 16-byte README and one initial commit.
- [x] All implementation work remains on build/notx-web-foundation.
- [x] main remains untouched.
- [x] After a sandbox reset, checked the GitHub tree and restored exact existing file contents; existing files were not blindly regenerated.

## Implemented frontend features

- [x] Responsive application shell and navigation.
- [x] Overview, chat, Projects, Knowledge, Runs, Providers, Integrations and Settings views.
- [x] Six-stage onboarding: Welcome, Model preference, Permissions, Personality, Review, Complete.
- [x] Onboarding Back, saved-step resume after refresh, Skip for current page session, and explicit restart.
- [x] Project and knowledge create/edit/delete/search flows in browser-local storage.
- [x] Conversation creation, project scoping, search and explicit delete with confirmation.
- [x] Overview counts, recent activity, chat lists and Knowledge search are scoped to the active project; switching projects selects only a conversation from that project.
- [x] Chat request context is bounded to the Agent gateway's 40-message limit; new user messages above 50,000 characters are rejected before forwarding.
- [x] Plain-text attachments: TXT, MD, JSON, CSV, YAML, LOG and source-text files; 32 KB max; unsupported binary/PDF/image formats are rejected.
- [x] Attachments are included in the submitted chat message; browser acceptance covers content forwarding, preview clearing, binary rejection and size limits. The browser workspace schema is revalidated on startup/save/restore and drops unknown credential-like fields.
- [x] Versioned full-workspace JSON export/import, backup validation, duplicate-ID rejection, secret-field filtering and delete-local-data controls.
- [x] Provider catalogue with official-site links; Configure stores non-secret local metadata only.
- [x] Telegram/Discord non-secret draft forms; WhatsApp clearly marked planned/unavailable.
- [x] Fixed graphite/crimson appearance; no theme chooser.
- [x] No Grok/xAI entry and no standalone X brand mark.
- [x] Original NotX banner is referenced from the separate Agent repository without modification. The separate square owner-provided mascot image and complete original pose pack are not yet committed as local Web assets; no replacement mascot was generated.

## Current NotX Agent integration (verified against Agent main)

- [x] Local-only Python bridge on 127.0.0.1.
- [x] Same-origin GET /api/agent/health maps to Agent GET /health.
- [x] Same-origin POST /api/agent/v1/chat/completions maps to Agent POST /v1/chat/completions.
- [x] Bearer token held in page memory only; cleared by refresh/disconnect and never persisted/logged.
- [x] Fixed loopback upstream, strict route allow-list, Host/Origin checks, request/response limits and bounded upstream timeout.
- [x] UI distinguishes gateway reachable from authenticated chat endpoint.
- [x] Overview and Runs state that chat is available but run/tool/approval/cancellation APIs are not exposed.

**Critical Agent capability limitation:** the inspected Agent gateway invokes Agent respond(), and the current respond() implementation calls providers.chat_completion(). It does not dispatch registered tools. The current Agent gateway exposes no HTTP run lifecycle, approvals, cancellation, tool execution, binary file attachment, provider configuration or messaging-integration endpoints. NotX Web cannot implement or claim those as live without a separately reviewed change to the NotX Agent repository.

## Local three-pass checks for the current working slice

1. **Pass 1 — static/JavaScript/Python/platform syntax:** PASS. Node static checker, browser-test JavaScript parse, embedded app JavaScript parse, Python compilation, Unix launcher syntax and launcher help passed.
2. **Pass 2 — feature/security/restore invariants:** PASS. Project isolation and overview counts, conversation deletion, text attachment constraints, full workspace backup/restore schema, credential filtering, provider URL sanitization, localStorage sanitization, token non-persistence, loopback/Host/Origin validation and honest Agent API status passed; all 9 Python bridge unit tests passed.
3. **Pass 3 — structure/accessibility/browser coverage:** PASS. 16 static IDs with no duplicates, static image alt text, dynamic attachment and import control labels, onboarding dialog semantics, reduced motion, four viewport widths, project isolation, backup restore, secret filtering, malformed backup rejection and platform CI wiring were checked. The test runner will execute the actual Chromium interactions in GitHub Actions.

## GitHub Actions browser history

- [x] Previous feature-branch commit 5955f020a27b716d07ab23ad278fcbd0fb45c850 completed all three jobs successfully (static, bridge and Chromium).
- [ ] The current uncommitted slice includes conversation deletion, text attachments, project isolation, versioned workspace backup/restore, localStorage sanitization, corrected chat/run status, Host/Origin validation, Windows/macOS/Linux launchers and expanded browser tests. Its new exact-head GitHub Actions run must pass before this slice is marked CI-verified.

## Platform status

- [x] Local Python bridge tests run successfully in the current editing environment.
- [ ] Windows CI matrix run for current launcher/bridge changes.
- [ ] macOS CI matrix run for current launcher/bridge changes.
- [ ] Linux CI matrix run for current launcher/bridge changes.
- [ ] Physical Android/Termux test. README contains a proposed Termux startup sequence, but no real phone run has been performed.
- [ ] Live end-to-end test against an actual configured NotX Agent gateway/provider. Chromium uses a mock same-origin Agent for deterministic browser tests.

## Remaining work / blockers

- Agent objective-run/tool execution orchestration and HTTP APIs, real run state, approvals, cancellation and emergency-stop status.
- Secure encrypted local conversation/project storage. Current browser localStorage is plaintext and is not a secure vault; do not store highly sensitive content.
- Durable attachment storage and real binary/PDF/image parsing/transfer.
- Provider/model configuration and live verification through Agent APIs. Current Provider Configure saves local metadata only; actual model setup is via the NotX Agent CLI.
- Real Telegram/Discord/WhatsApp adapters and authenticated connections.
- Production data lifecycle/search guarantees and encrypted at-rest storage; the current localStorage store and exported backups are plaintext.
- Vendor/verify official provider logo assets for offline use.
- Commit the owner-provided original square mascot image and complete pose pack locally, with source hashes; do not redraw or substitute the mascot.
- Full visual regression, accessibility audit and physical device testing.

## Honest release status

This is a functional local frontend prototype with live model-chat bridging, not a complete autonomous NotX Web product. The current Agent backend contract is too narrow for tool execution and run management. Do not mark the project 100% complete or production-ready until the remaining dependencies above are implemented and verified.

## Test reporting rule

For each new vertical slice, run three independent checks. If any check fails, fix it and rerun all three for that slice. Do not record environmental blockers as passes. Do not claim zero bugs beyond tested scope.


## 2026-12-09 repository and contract reconciliation

### Exact-head test-fix evidence

- Commit `0989ae807fcfbf3052ad33a0bf92916dc796f1e0` fixes the project-scoped conversation browser assertion in `tests/browser-smoke.mjs`.
- GitHub Actions run [#19](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48168207320) completed successfully on that exact commit: **5/5 jobs passed**.
- The browser job reported all four passes: six-stage onboarding/responsive shell/workspace CRUD; objective chat/provider links/credential safety; workspace JSON export/restore/secret filtering; mobile navigation/theme removal/safe settings.
- Static checks passed. Bridge tests and launchers passed on Ubuntu, Windows and macOS.
- A later documentation-only commit `53cb9124c6f2fefbf9d17a6a22fd2a9d74088c19` updated the implementation plan. Its new workflow is being run separately; no application source or test code changed in that documentation commit.

### Newly verified product dependencies

- Current `TheNotXDev/NotX-Agent` `main` gateway exposes `GET /health` and authenticated `POST /v1/chat/completions`. It does not expose objective-run, tool-execution, approval, run-status or cancellation HTTP routes. NotX Web must describe the current integration as model chat only.
- NotX Agent PR #15 is open and unmerged. It must not be treated as part of Agent `main`; its gateway diff does not add Web-facing run/approval/cancellation endpoints.
- The newer uploaded `NotX-Web-Redesigned.html` is a local demo/UI reference, not a replacement for this branch's functional application: it makes no Agent network request, submits demo-only replies, and its Stop control is disabled.
- The uploaded Project Pack specifies official provider marks only. The current LobeHub-hosted icon feed has not been verified as an official source for every mark; use text-only provider labels until per-provider official-source provenance is recorded.
- The newer HTML contains 12 embedded PNG pose candidates, but those images are not yet a separately verified, vendored asset pack in this repository. Preserve the supplied bytes and add them only with a pose mapping and SHA-256 manifest. Do not generate replacement mascot art.

### Current release boundary

The branch is still a functional local frontend prototype with live model-chat bridging, not a complete autonomous agent interface. Runs, tools, approvals, cancellation and Emergency Stop acknowledgement remain unavailable until the targeted NotX Agent branch exposes and tests corresponding HTTP contracts. Browser localStorage and exported backups remain plaintext; they are not encrypted storage or an E2E privacy implementation. Physical Android/Termux and live-provider acceptance remain separate operator tests.


## Obscura engine migration — 2026-12-09

- [x] Replaced the unverified third-party LobeHub provider-logo feed with text-only official provider-name links pending verified vendor assets.
- [x] Added a read-only loopback Obscura CDP status check to the local Web bridge and Integrations screen. The status endpoint never starts or controls Obscura.
- [x] Browser smoke runner now uses `playwright-core` only as a CDP client and connects to an externally started Obscura process.
- [x] CI downloads the pinned Obscura v0.2.8 Linux x86_64 archive and verifies SHA-256 `f651a7f478affbc386d2b1a64b8583893b7d81760fb00de7b1ce75a7f8c244ec` before startup. Chromium installation was removed from the browser job.
- [x] Exact-head Obscura v0.2.8 browser smoke compatibility verified on run #58 (commit `aba9a0f8d71c772bf944282af35991783d5acb11`); all five jobs passed, including all four browser smoke passes and bridge tests on Ubuntu, Windows and macOS. No Chromium binary is installed or launched.
- [ ] Native macOS/Windows/Android Obscura installation acceptance; CI currently uses Linux x86_64 for the browser engine and retains the existing OS matrix for the Python bridge.
- [ ] Agent browser-tool/MCP dispatch, objective-level use, permission enforcement and run-status integration. The Agent main API does not expose these endpoints, so the UI currently provides status diagnostics only.

The Obscura release is pinned for reproducibility, not because this project has independently certified all web-platform compatibility. Keep the browser-engine CI failing if Obscura cannot satisfy the existing smoke behaviours; fix or explicitly scope test incompatibilities rather than swapping in Chromium.


## Obscura browser acceptance — 2026-12-09

- [x] Browser smoke runner uses Obscura v0.2.8 over CDP; no Chromium binary is installed or launched.
- [x] Provider navigation assertion now waits for the provider view to render before checking the official-site link.
- [x] Conversation deletion confirmation is made deterministic in the Obscura browser test, then the resulting empty state is asserted.
- [x] Workspace export is verified by capturing and parsing the actual generated JSON Blob; the test does not depend on a browser download event that Obscura does not expose in this setup.
- [x] All four browser smoke passes passed against Obscura on exact commit `a92e0b549f80c60e304ab4a01cd313452d8ee4b4`.
- [x] GitHub Actions run [#40](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48233917225) passed **5/5 jobs**: static checks, Obscura browser smoke, and bridge/launcher checks on Ubuntu, Windows and macOS.
- [x] README and `docs/OBSCURA.md` now distinguish the owner-selected source project `typerobot/obscura` from the binary release endpoint referenced by that project's README.
- [x] Corrected the implementation-plan asset inventory: the 12 embedded mascot pose candidates are in the uploaded redesigned HTML, not a separately supplied pose-pack directory/manifest.

### Current branch boundary after run #40

The Obscura browser acceptance and cross-platform Python bridge/launcher CI are green on the recorded exact head. This is not production completion: the Agent `main` gateway still exposes only health and authenticated chat-completions, so real objective runs, tool dispatch, browser MCP execution, approvals, cancellation and Emergency Stop acknowledgement remain blocked on the separate Agent API. Do not modify the Agent repository or fake those capabilities in the Web UI. Browser localStorage and JSON exports remain plaintext; durable encrypted storage, real provider/integration verification, official provider logo assets, local mascot portrait/pose asset import, physical Android/Termux testing and live provider tests remain outstanding.


## Launch and terms acceptance — 2026-12-09

- [x] First-run launch page has one prominent **Get Started** action; no Explore System action is present.
- [x] The launch halo runs once for nine seconds; mascot artwork remains static and the halo is disabled for `prefers-reduced-motion`.
- [x] Terms & privacy screen blocks setup until the user checks **I Accept**; the disclosures accurately describe plaintext localStorage/exports, hosted-provider data transfer, and unavailable Agent execution APIs.
- [x] Terms acceptance is stored as non-secret local state; returning users with completed onboarding do not see the first-run gate again.
- [x] Deleting the local workspace resets the launch gate as well as the browser workspace.
- [x] Obscura browser smoke and all platform bridge/launcher checks passed 5/5 on exact code commit `0fa75a1d48fbde9321e7abb8160464be284c399c`, GitHub Actions run [#47](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48234381184).

The later commits `26932ce`, `47e09c4` and `984572c` update only README, implementation-plan and design-system documentation for this flow; their CI runs are being checked separately.


## Credential and permission-boundary hardening — 2026-12-09

- [x] Provider configuration forms collect only non-secret model metadata; no API-key input is present. Live provider credentials remain in the Agent CLI/runtime.
- [x] Telegram and Discord draft forms collect only non-secret scope metadata; no bot-token input is present and no connection is attempted.
- [x] Settings displays requested permission defaults as local preferences, clearly marked **not enforced**. It does not expose controls that imply browser-side permission changes can grant runtime access.
- [x] Provider URL validation rejects embedded userinfo, query parameters and fragments.
- [x] Static checks, all four Obscura browser smoke passes, and Ubuntu/Windows/macOS bridge and launcher tests passed 5/5 on exact commit `3b8241f7e58344be27429f90a3ddd47c57a2f070`, GitHub Actions run [#55](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48234715442).


The latest green run verifies the Web repository's current CI scope; it does not certify a production autonomous agent or replace the outstanding Agent API, encrypted storage, local mascot import, provider verification, integrations and physical Android/Termux acceptance.


## Obscura installer and asset inventory — 2026-12-09

- [x] Installer platform selection, Android rejection, archive SHA-256 verification, tar/zip traversal protection, verified mocked install, and no-overwrite behavior are covered by `tests/test_obscura_installer.py`.
- [x] The workflow runs every `test_*.py` file, not only the original bridge test module.
- [x] Obscura status can discover the pinned user-home install, `NOTX_OBSCURA_PATH`, or PATH; status remains read-only and never launches the binary.
- [x] Exact-head run #87 passed 5/5 jobs, including Obscura browser smoke and Python bridge/installer tests on Ubuntu, Windows and macOS: [GitHub Actions run #87](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48236987417), commit `3dc4eb056d27c599b5d8e15435dfd0b9c6eb2d51`.
- [ ] Project Pack original mascot files were verified by size, WebP signature and SHA-256, but were not yet imported as binary files in the Web repository. The hero banner still uses a remote Agent-repository URL.
- [ ] Physical Android/Termux testing remains pending; the official Obscura v0.2.8 release provides no Android/Termux binary.


## Asynchronous Agent run integration — 2026-12-09

### Web branch exact-head evidence

- [x] Objectives page submits asynchronous run requests when the connected Agent supports the candidate API.
- [x] Runs page lists Agent-backed run history, detail state, recent events and per-run tool-step outcomes.
- [x] Pending approvals are fetched from the Agent and decisions are sent through the authenticated local bridge.
- [x] Per-run cancellation and global Emergency STOP are wired to authenticated Agent routes; the UI waits for backend acknowledgement and does not claim completion prematurely.
- [x] Refresh/reconnect path can reattach to saved Agent run IDs and continue polling the durable Agent run record.
- [x] Workspace import preserves the browser's existing Terms acceptance instead of resetting the launch gate.
- [x] Exact Web commit `f79c277b98a02f27a6c12dc541b9d969a0a5d03f` passed [Actions run #208](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48253613895): static checks, Obscura browser smoke and Python bridge/launcher tests on Ubuntu, Windows and macOS (**5/5 jobs**).

### Agent candidate state

- [x] Agent run API work is isolated in Draft PR #17, branch `feature/web-local-api-v1`, based on `integration/v1-final-candidate`.
- [x] Candidate implements durable run/event records, Agent permission-checked objective execution, scoped approval broker, cooperative cancellation, persistent Emergency STOP control, restart recovery and active-conversation delete protection.
- [ ] Agent PR #17 exact latest-head Actions matrix has not yet been confirmed green. Earlier run #690 failed on three compatibility/migration tests; subsequent fixes and regression coverage were committed. Later runs were cancelled by newer commits, with the latest candidate still being re-tested.
- [ ] Agent `main` is unchanged. Do not describe PR #17's endpoints as available in Agent main until the PR and its V1 base chain are reviewed and merged.

### Remaining acceptance gates

- Browser storage and exports remain plaintext; encryption/key management is not implemented.
- Original owner mascot banner/portrait bytes remain inventoried but not locally bundled; the page still depends on a remote banner URL.
- Obscura is not yet dispatched through the Agent tool registry for live page automation.
- Provider verification, live messaging adapters, `notx start`, physical Android/Termux and native non-Linux Obscura tests remain open.
- Manual accessibility, security/threat-model and real-provider/device acceptance are still required.


## Agent-managed Obscura readiness integration — 2026-12-09

- [x] Agent candidate adds a read-only authenticated `GET /v1/browser/status` that distinguishes a verified Obscura v0.2.8 executable from the current profile's permission to use browser tools.
- [x] Web local bridge allows the exact Agent readiness route and forwards the bearer token only from page memory.
- [x] Integrations no longer treats a loopback CDP response as proof that objective browser automation is ready. It queries the connected Agent and distinguishes missing engine, disabled browser capability, older Agent API and disconnected states.
- [x] Obscura browser smoke mock now returns Agent readiness via the authenticated route and checks that the UI receives it.
- [x] Agent run [#729](https://github.com/TheNotXDev/NotX-Agent/actions/runs/48257030705) passed 10/10 on exact commit `1eb3b1ea438f39ce687206d8b6307800ed25853e`, including Obscura v0.2.8 live stdio MCP smoke and Ubuntu/Windows/macOS tests.
- [ ] Agent exact-head run #732 is queued for the later readiness endpoint, authenticated gateway test and API documentation commits.
- [ ] Web exact-head run #239 is still running for the latest readiness client and browser smoke test. All five jobs must pass before this latest Web head is CI-verified.

The Web and Agent PRs remain draft. Neither repository's `main` branch has been changed or merged. LocalStorage/workspace exports are still plaintext; exact owner mascot assets are not yet bundled locally; messaging integrations, live providers, unified `notx start`, physical Android/Termux tests and independent security/accessibility acceptance remain open.
