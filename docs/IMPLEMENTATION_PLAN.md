> Historical web prototype documentation. For the standalone Node runtime, use [README](../README.md) and [release review](RELEASE_REVIEW.md).

# NotX Web — Implementation Plan

**Repository:** `TheNotXDev/NotX-Agent-Web`  
**Working branch:** `build/notx-web-foundation`  
**Base:** `main` at `756195f87154313e84c59677c29ae11fdb66e41b`  
**Product boundary:** NotX Web is a separate local-first interface. It must not be merged into or replace the NotX Agent repository.

## 1. Baseline audit

The repository was found in the connected GitHub account. The default branch `main` contains only a 16-byte `README.md`, one initial commit (2026-12-04), and no application code, assets, workflow files, or pull requests. The repository is public and the connected account has admin/push permission. Work therefore starts from a clean feature branch; `main` remains untouched until review.

Existing source material available outside the repository:
- Previous NotX Web standalone HTML and project ZIPs.
- The uploaded `NotX-Web-Redesigned.html`, which contains 12 embedded transparent PNG pose candidates. These are not a separately supplied pose-pack directory or manifest; use only after exact-byte extraction, pose mapping, and hash verification. The Project Pack's two standalone original mascot files remain the confirmed source assets.
- Product requirements recorded in the NotX Web project context and two user-provided mobile screenshots.

## 2. Product outcome

Build a polished, mobile-first NotX Web application interface with the product identity:

> **You Set the Goal. I’ll Find My Path.**

NotX is an objective-driven agent interface, not a generic chatbot. The interface must make objectives, plans, permissions, tool execution status, and user control explicit. Until a real NotX Agent backend is connected, the UI must clearly identify demo/offline behavior and must never fake provider inference, tool execution, or successful external integrations.

## 3. Non-negotiable product and brand rules

1. Use the user's original NotX mascot images only. Keep the mascot's face, hood, costume, proportions, and original colours unchanged.
2. Use different original transparent mascot poses in context-appropriate places; do not repeatedly stretch the same full portrait across every screen.
3. Do not create or use a standalone X mark / X emblem as the NotX logo. The mascot is the brand mark. X details that are already part of the user's original mascot artwork remain part of that artwork and must not be edited.
4. Do not use Grok/xAI provider identity or logo anywhere in the product.
5. Provider logos must be real brand assets, not invented local substitutes. Provider logo and provider name are links to the provider's official website; the configure action is separate.
6. Do not create mascot animations in this phase.
7. Remove the user-facing theme chooser. Keep one consistent NotX dark / graphite / controlled-crimson appearance.
8. Do not copy Hermes branding or source code.
9. Keep NotX Web separate from NotX Agent. Integrate only through a documented local-agent API contract.
10. Do not persist API keys, bot tokens, or other secrets in browser storage. A future backend/secure store must own real secrets.

## 4. Screens and feature scope

### A. Entry and onboarding
- Branded launch entry with one clear Get Started action, a one-time nine-second halo reveal, an explicit Terms & privacy gate, and an I Accept control that unlocks Continue. Keep mascot artwork static and respect reduced-motion preferences.
- First-run setup with provider/model selection, permissions, personality, review, completion, back/forward navigation, and persisted non-secret progress.
- No theme selection step.
- Clear local-first and offline/backend status disclosure.

### B. Workspace shell
- Responsive desktop navigation and mobile drawer.
- Persistent brand/navigation shell, workspace selector, current project, connectivity state, and account/profile controls (local prototype only).
- Keyboard focus, Escape-to-close overlays, and touch-sized mobile controls.

### C. Overview
- Purposeful overview with a concise greeting, objective CTA, project/conversation summaries, recent activity, and task status.
- Use a relevant mascot cutout for the overview hero; frame artwork so the pose is visible and not cropped awkwardly.
- Never show fabricated usage counters or successful task metrics.

### D. Objective chat / execution workspace
- Objective-first composer rather than generic "ask me anything" framing.
- Conversation list, new conversation, search, active model selector, attachments UI, send/stop controls, and clear execution status.
- Use the user's original mascot avatar/pose for assistant identity and contextual empty states.
- Demo responses must explicitly say the agent is offline and cannot execute objectives until connected.
- Stop control must be visually and behaviorally honest: no false claim that a background task has stopped when no backend task exists.

### E. Projects and knowledge
- Create, rename, select, and delete projects with safe confirmation.
- Create, search, open/preview, and delete knowledge entries in local demo storage.
- Clear empty, loading, and error states.
- Keep project and conversation data separated by workspace in the UI model.

### F. Runs / activity
- Execution timeline with real status semantics: queued, running, waiting for approval, completed, failed, cancelled, unavailable.
- Demo/offline state must not invent tool calls or progress.

### G. Providers and integrations
- Provider catalogue (no Grok/xAI) with genuine logos, provider names, official-site links, and separate configure actions.
- Provider configuration UI for non-secret provider/model metadata only (base URL, model ID and display name). Credentials and live provider verification stay in the NotX Agent CLI/runtime; the Web form must not collect API keys.
- Provider connectivity check must be disabled/demo-labelled until a backend adapter exists.
- Telegram and Discord configuration drafts with owner/admin, allow-list, destination, and command permissions; secrets are discarded and not persisted.
- WhatsApp may be shown only as planned/not connected until its adapter exists.
- Provider protocols are not interchangeable; show appropriate limitations rather than claiming one generic endpoint works for all.

### H. Settings, permissions, and data
- Model configuration, permissions (Connected App / Web / Global), integrations, personality, storage/data, and security.
- No theme chooser.
- Terminal permission defaults and risk approval must be explicit; no silent escalation.
- Local export/import and user-initiated delete-local-data flow.
- Security notes for local browser storage and future backend secret handling.

## 5. Design direction

- Premium graphite/near-black surfaces, controlled crimson accents, restrained borders, clear typography and deliberate whitespace.
- The user's mascot artwork is the visual signature. Use the 12 pose files according to context: showcase/reach for welcome, working for execution, thinking/idea for planning, presenting for knowledge/overview, thumbs-up for success, relaxed for idle, waving for welcome, laughing for playful empty states, angry only for clearly playful/error context, sleeping for inactive state.
- Use a shared token system for colour, spacing, typography, radii, shadows, and focus states.
- Avoid generic AI dashboard templates, excessive neon/glow, decorative X marks, fake data, fabricated testimonials, placeholder provider logos, and emoji-as-icons.
- Responsive first: small Android viewport, tablet, desktop, and wide desktop.
- Reduced-motion support; no mascot animation in this phase.

## 6. Technical architecture (initial implementation)

- Phase 1 should remain a standalone static frontend that opens locally without a build step, unless the existing repository/source audit demonstrates a better supported runtime.
- Keep application code in clear modules where practical; avoid an unnecessarily monolithic file if the project evolves into a bundled application.
- Use a documented state/storage layer. In demo mode, persist only non-secret local UI data and visibly disclose that browser storage is local and not encrypted.
- Define a versioned API boundary for the future NotX Agent local runtime. Do not send credentials directly from browser to arbitrary endpoints.
- Keep provider-specific adapters on the backend; front end stores only non-secret model metadata and temporary inputs.
- Provide a GitHub Actions workflow for static checks and GitHub Pages-compatible output when appropriate.
- Maintain an asset manifest with original source/provenance and hashes for user-provided mascot assets and third-party brand logo assets.

## 7. Execution order and quality gates

Each task is completed as a vertical slice, then tested in three independent passes. A task cannot be marked complete until all three passes pass. If any defect is found, fix it and rerun all three passes for that task.

| Task | Deliverable | Three required passes |
|---|---|---|
| 0. Repository + plan | This plan, branch, source inventory | Git state/branch audit; source/asset audit; requirement/brand audit |
| 1. Foundation | Project scaffold, README, design tokens, architecture/API contract, asset manifest | HTML/JS/static lint; route/state/storage checks; responsive/accessibility checks |
| 2. Application shell | Navigation, responsive header/sidebar, mobile drawer, global status | Desktop route navigation; mobile touch/keyboard checks; persistence/reload checks |
| 3. Overview | Workspace overview and contextual mascot artwork | Content/brand check; layout and crop check; mobile/desktop browser check |
| 4. Objective workspace | Chat, composer, conversation lifecycle, attachments UI, demo/offline state | Message flow; persistence/search/export; offline/safety-state checks |
| 5. Projects + Knowledge | Workspace separation, CRUD, search, preview, deletion | Create/update; search/preview; delete/reload/isolation |
| 6. Providers + integrations | Clickable real logos/names, provider configuration, Telegram/Discord drafts | Link/asset audit; config persistence and secret-discard tests; mobile/accessibility test |
| 7. Runs + Settings | Honest task status, permissions, local data controls, security settings | State semantics; permissions/secret handling; export/delete/reload |
| 8. Release hardening | CI, docs, final asset/package checks, browser regression report | Build/static scan; three viewport browser checks; clean ZIP/repository verification |

**Gate rule:** No advancing past a task while a reproducible defect remains. Report environmental limitations (for example, a blocked external CDN) separately; do not silently mark unavailable checks as passed.

## 8. Acceptance criteria

- The repository contains a runnable, documented NotX Web application and its required assets.
- The user's original mascot artwork is reused without alteration and with purpose-specific placements.
- No standalone X emblem, Grok/xAI provider, theme chooser, fake provider logo, or mascot animation remains.
- Provider logo and provider name open the correct provider website; configure opens the local configuration flow.
- The core UI paths work on Android-sized screens and desktop.
- No API keys, bot tokens, or secrets are persisted in localStorage/sessionStorage or written to logs.
- Offline/demo state is honest and cannot be mistaken for real AI execution.
- All task gates and final regression checks are recorded in `VERIFICATION.md`.
- `main` remains untouched until the feature branch has passed review and the user chooses to merge.

## 9. Known limitations / decisions to defer

- Real model inference, tool execution, terminal/filesystem/browser actions, emergency stop, durable conversations, and Telegram/Discord/WhatsApp connections require corresponding NotX Agent backend APIs.
- Local browser storage is not equivalent to encrypted on-disk project storage.
- A real secure secrets vault and multi-device sync are backend/runtime work.
- Provider logos and links must be checked against official sources and maintained with source/attribution records.
- Backend API schema, authentication model, packaging/deployment target, and exact production database are pending integration decisions; do not invent them in the frontend.

## 10. Change control

Work in `build/notx-web-foundation`. Make small, reviewable commits by task. Do not force-push, rewrite `main`, alter the NotX Agent repository, or claim production readiness. Once all planned tasks pass, open a pull request for review rather than merging automatically.


## 11. Audit addendum — 2026-12-09

This addendum supersedes older assumptions where the uploaded NotX Web Project Pack, the newer `NotX-Web-Redesigned.html`, or the current NotX Agent repository provide more recent evidence. It does not replace the task gates above.

### Verified repository and source baseline

- The working repository is `TheNotXDev/NotX-Agent-Web`; all work stays on `build/notx-web-foundation`. The initial `main` branch remains unchanged and must stay unchanged until the owner chooses to merge a reviewed PR.
- The existing feature branch is the implementation base. Do not replace its `index.html` wholesale with the newer standalone HTML: the feature branch already contains the local Agent bridge and browser/bridge tests, while the uploaded standalone HTML is a visual/demo prototype with no network request to NotX Agent.
- The uploaded standalone HTML contains useful visual refinements and 12 embedded PNG pose candidates. Those embedded images are supplied reference material, not yet a separately verified asset package. Preserve their bytes; map and hash them before importing them as local assets. Do not redraw, recolour, crop destructively, animate, or invent additional mascot artwork.
- The uploaded Project Pack's provider asset manifest is authoritative for this product: provider logos are text-only until each exact logo is verified from an official provider source and its provenance is recorded. The current branch's third-party curated logo feed is not sufficient evidence of official-source provenance for final release. Keep provider names linked to official provider websites; use text labels until approved logo files are available.
- The brand exclusions remain: no standalone X emblem, no Grok/xAI entry or logo in the Web UI, no mascot animation, and no generic Hermes branding or copied Hermes source.

### Verified NotX Agent dependency boundary

The current NotX Agent `main` gateway exposes only:
- `GET /health`
- `POST /v1/chat/completions` (authenticated bearer token; model chat response)

The current gateway calls the model response path. It does not expose Web-facing HTTP endpoints for objective-run orchestration, registered tool execution, run events/history, approval requests, cancellation, or an Emergency Stop acknowledgement. The local Web chat bridge may therefore expose real model chat only. The Runs screen and related controls must remain explicitly unavailable until matching Agent APIs exist and are merged into the Agent branch being targeted.

NotX Agent PR #15 is open and unmerged. Its CLI/runtime and tool work must not be treated as part of Agent `main`; inspection of its gateway diff did not identify new Web-facing run/approval/cancellation routes. Do not build the Web against unmerged PR behavior or change the Agent repository as part of this Web-only task.

### Updated execution sequence

1. **Task 0 — Repository, source and contract audit:** completed as an inspection baseline. Keep the current main/feature separation and record external blockers honestly.
2. **Task 1 — Design and asset reconciliation:** apply the uploaded redesign's visual direction to the existing functional app in small screen-level changes; import only owner-supplied mascot images after exact-byte hashes and pose mapping are recorded; change unverified provider logo art to text labels.
3. **Task 2 — Workspace shell and onboarding:** verify desktop, tablet and narrow Android layouts, navigation, first-run flow, restart, keyboard focus, reduced motion, and visible Agent connection states.
4. **Task 3 — Conversations, projects and knowledge:** verify project isolation, chat continuation, supported text attachments, search, export/restore, and deletion. Clearly disclose that browser localStorage and exports are plaintext and not a secure vault.
5. **Task 4 — Agent bridge and provider status:** retain the fixed loopback, same-origin, bearer-token-in-memory bridge. Verify live chat only against the current Agent API contract; keep provider configuration metadata-only in Web and configure real credentials through the Agent CLI.
6. **Task 5 — Runs, permissions and stop semantics:** show real run/approval/cancellation states only after an authenticated Agent API contract and implementation exist. Until then, label those functions unavailable; never simulate a running task or successful stop.
7. **Task 6 — Security and data lifecycle:** define and test secret handling, plaintext disclosure, project boundaries, deletion semantics, backup handling, and the future encrypted durable-storage dependency before any production privacy claim.
8. **Task 7 — Cross-platform and accessibility acceptance:** run CI on Linux, Windows and macOS; perform manual desktop/mobile accessibility and visual review; keep physical Android/Termux and live-provider results as separate operator tests, not inferred from CI.
9. **Task 8 — Release review:** run the full three-pass gate on every changed slice, reconcile docs and asset manifests, verify a clean checkout/package, then open a review PR. Do not merge automatically.

### Gate reporting for the current test-only fix

Commit `0989ae807fcfbf3052ad33a0bf92916dc796f1e0` fixes a brittle project-conversation browser-test locator. On its exact-head Actions run, static checks, all four browser smoke passes, and Linux/Windows bridge jobs passed. The macOS job remained queued at the time of this addendum; the parent revision had passed the same macOS bridge job, and the fix changed only the browser test file. Record the exact-head macOS rerun as pending until GitHub reports a result. Do not describe this as a fully green exact-head matrix yet.

### Three independent reviews for each implementation slice

- **Review A — correctness:** static/syntax validation, API/schema contract, state transitions, data isolation and error handling.
- **Review B — security and truthfulness:** no secret persistence, no unsafe network/path behavior, honest offline/demo/API states, correct delete/export semantics.
- **Review C — user experience and platform:** browser interaction, keyboard/accessibility, reduced motion, responsive viewports and relevant OS/launcher matrix.

A slice advances only when all three reviews pass. Environmental or unavailable checks stay pending; they are never converted into passes.


## 12. Obscura browser-engine decision and implementation slice — 2026-12-09

- The selected agent-side browser engine is **Obscura**, not a Chromium installation. Obscura is a separate Rust/V8 headless engine that exposes Chrome DevTools Protocol; the browser smoke suite connects to it over CDP using `playwright-core` as a protocol client only. The browser used by a person to open NotX Web remains their normal browser.
- CI pins Obscura `v0.2.8` Linux x86_64 and verifies the release SHA-256 before extraction. The CI workflow must not install or launch Chromium as a fallback.
- The local Web bridge may inspect only the loopback Obscura `/json/version` endpoint. It must not silently start the browser or expose its CDP control port to LAN/public interfaces.
- This diagnostic does not equal objective-level browser automation. The inspected Agent `main` gateway still has no browser-tool/MCP dispatch endpoint; do not claim the Agent can navigate pages until that backend contract and its permission/approval path are implemented and tested.
- Obscura compatibility is an independent implementation and may differ from Chromium on long-tail CSS and browser APIs. Preserve failing acceptance cases as blockers; do not fall back to Chromium to make CI green.


## 11. Current implementation status — 2026-12-09

### Completed and CI-verified on the working branch

- Standalone HTML/CSS/JavaScript frontend with the local Python bridge and Windows, macOS, Linux launchers.
- Responsive workspace shell, overview, objective chat, project and knowledge CRUD, local search, import/export and delete flows.
- First-run launch screen, single nine-second reduced-motion-aware halo reveal, Terms & privacy gate, and six-stage onboarding.
- Obscura v0.2.8 CDP smoke suite; no Chromium binary is installed or launched.
- Provider catalogue with official-site links and non-secret metadata forms; no API-key or bot-token fields in the Web UI.
- Telegram/Discord non-secret configuration drafts; WhatsApp and live adapters remain clearly unavailable.
- Honest runtime, Runs, permission and storage disclosures; provider URLs and local bridge boundaries validated.
- Cross-platform bridge/launcher CI on Ubuntu, Windows and macOS.

### Not complete / external dependencies

- The current NotX Agent `main` gateway has only health and authenticated chat-completions routes. Objective execution, registered tool dispatch, Obscura tool invocation, run lifecycle/events, approvals, cancellation and Emergency Stop acknowledgement require Agent-side APIs. The Agent repository remains untouched under the separate-repository constraint.
- End-to-end encrypted and durable local conversation storage is not implemented. Browser localStorage and exported JSON are plaintext; this prototype must not be presented as a secure vault.
- Real provider verification, secure credential management, Telegram/Discord/WhatsApp live adapters, and multi-device/offline checkpoint synchronisation are not implemented.
- The Web repository still starts through `python server.py` / `start.sh` / `start.bat`; the requested unified `notx start` entry point needs a coordinated Agent CLI change and is not available in the current Agent CLI.
- Owner-provided mascot portrait and embedded pose candidates have not yet been imported as verified local repository assets; the existing banner is still loaded from the separate Agent repository. Official provider logo assets remain omitted pending provenance verification.
- Obscura CI verifies Linux x86_64 only. Physical Android/Termux and native Obscura runtime acceptance on Windows/macOS remain unverified; the v0.2.8 release does not publish an Android/Termux archive.
- No pull request has been opened and `main` remains untouched. Do not mark this project production-complete until the above dependencies and manual platform checks are resolved.


Historical CI note clarification: the earlier statement that the exact-head macOS rerun was pending is superseded by run #59 on commit `ee18a0601b262f65dfa0ef186a59f02bee6481b8`, where static checks, Obscura browser smoke and Ubuntu/Windows/macOS bridge tests all passed.


## 13. Three-pass review results — 2026-12-09, exact head `ee18a0601b262f65dfa0ef186a59f02bee6481b8`

### Review A — correctness: PASS for the Web branch CI scope

- Exact-head run #59 passed static checks, the Obscura v0.2.8 browser smoke suite, and Python bridge/launcher tests on Ubuntu, Windows and macOS (5/5 jobs).
- Browser coverage exercised onboarding, responsive layouts, local project/conversation flows, import/export, text attachment acceptance/rejection, and authenticated chat forwarding to the local mock Agent.
- The status bridge is read-only and checks only the configured loopback Obscura CDP version endpoint.

### Review B — security and truthfulness: PARTIAL, production blockers remain

- Provider API-key and Telegram/Discord bot-token inputs were removed from the Web forms because there is no secure Agent credential endpoint. Permission settings are shown as local requested defaults, not as enforced runtime switches.
- Agent bearer tokens remain page-memory-only; the Python bridge binds to loopback and uses an allow-listed route set. Obscura CDP is not exposed on LAN by the Web bridge.
- Browser localStorage, attachment text and JSON backups remain plaintext. No encryption-at-rest or E2E claim is made. The current hero banner is still fetched from the Agent repository, so the app is not fully asset-offline. These are unresolved risks, not review passes.

### Review C — user experience and platform: PARTIAL

- Obscura v0.2.8 passes the Linux x86_64 CI smoke suite. Python bridge/launcher checks pass on Ubuntu, Windows and macOS.
- Native Obscura runtime checks on Windows/macOS and physical Android/Termux acceptance have not been run. The v0.2.8 release does not publish an Android/Termux archive.
- Real keyboard/screen-reader review and independent manual mobile-device review remain outstanding; passing Playwright viewport checks is not a substitute.

The three-pass gate is therefore **not fully passed**. Only Review A is fully green; Reviews B and C remain conditional until their stated blockers are resolved. Do not open a release or mark production complete on the strength of CI alone.


## 14. Pinned Obscura installer and source mascot inventory — 2026-12-09

- [x] Added `scripts/install_obscura.py`: OS/CPU selection for published v0.2.8 archives, SHA-256 verification, download/extraction caps, archive traversal/symlink/special-file rejection, non-overwrite install, manifest recording and explicit manual start command.
- [x] The installer deliberately rejects Android/Termux. The selected Obscura v0.2.8 release does not publish an Android archive, and Linux ARM64 is not assumed compatible with Android/Bionic.
- [x] Added unit tests for supported and unsupported platforms, digest mismatch, tar/zip path traversal, mocked verified install, and existing-install overwrite refusal. Workflow now executes all `test_*.py` files.
- [x] Obscura status discovery now checks the pinned home-directory install, `NOTX_OBSCURA_PATH`, or PATH and displays a correctly quoted start command; it never launches the process.
- [x] Exact owner-provided mascot banner and portrait bytes were inspected in the uploaded Project Pack. Both files carry RIFF/WEBP bytes despite their `.png` source names. Sizes and hashes are recorded in `docs/ASSET_PROVENANCE.md`.
- [ ] The two mascot originals are not yet bundled as binary files in this repository, so the launch banner still depends on the separate Agent repository and offline asset completion remains pending.
- [x] Exact-head Obscura installer/browser/bridge CI run #87 passed all five jobs on commit `3dc4eb056d27c599b5d8e15435dfd0b9c6eb2d51`.


## 15. NotX Web asynchronous Agent integration — 2026-12-09

This addendum supersedes earlier statements that no Agent/Web PR had been opened or that Agent run lifecycle support had not been started. Historical entries above are retained as a dated record of the earlier state.

### Current branch and CI facts

- Web implementation branch: `build/notx-web-foundation`; Draft PR #1 targets Web `main`.
- Latest recorded Web acceptance run: GitHub Actions run [#208](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/48253613895), exact head `f79c277b98a02f27a6c12dc541b9d969a0a5d03f`: **5/5 jobs passed** (static checks, Obscura browser smoke, and bridge/launcher matrix on Ubuntu, Windows and macOS).
- The Web client now submits asynchronous objectives, polls the Agent run resource, displays persisted run/event and tool-step state, renders pending approval controls, supports cancellation, and exposes the global Emergency STOP action. The Python bridge allowlists the corresponding same-origin Agent routes.
- Workspace import preserves the operator's already-accepted Terms consent; consent is not treated as portable project data.
- Agent API implementation is in separate draft PR #17, branch `feature/web-local-api-v1`, based on `integration/v1-final-candidate`. The Agent `main` branch is unchanged and still has the old limited gateway contract.
- Agent PR #17's CI is **not yet verified green on its latest head**. Several prior test attempts were cancelled by newer commits; one earlier completed run exposed schema migration, malformed-body compatibility and approval-event test issues, which were corrected in later commits. Do not mark the Agent API gate passed until the latest exact-head matrix completes successfully.

### Agent API candidate scope

- Durable project-scoped objective runs, state transitions, result persistence, ordered event history and tool-step event summaries.
- Authenticated list/detail/event endpoints and bounded asynchronous objective queue.
- Per-objective cooperative cancellation, including managed child-process termination and safe queued-run cancellation.
- In-memory operator approval broker routed through the Agent's existing permission/approval checks. Approval details are not written into the durable event history; common credential formats are redacted from the UI details.
- Global Emergency STOP status/activation through the Agent's persistent stop latch; resume remains an explicit local CLI action.
- Gateway startup marks unfinished persisted work interrupted; it does not silently resume jobs after a restart.
- Active conversations cannot be deleted while an objective run is still active; deletion is rejected instead of orphaning execution state.
- Existing authenticated chat route remains backward-compatible.

### Remaining blockers — do not mark production-ready

- Agent PR #17 and its V1 base chain remain unmerged; current Agent `main` does not yet expose these run APIs.
- Agent API latest exact-head Actions result is pending/in progress; matrix must pass before review/merge.
- Obscura remains installed/status-diagnosed separately; Agent tool registration and actual Obscura page navigation/automation are not integrated.
- Browser localStorage, text attachment content and exported workspace JSON remain plaintext; encrypted storage, key management and a reviewed threat model remain unimplemented.
- The two exact owner-provided mascot WebP files are verified and hash-recorded but are not yet bundled in this repository. The current hero still uses a remote Agent-repository banner; offline asset completion remains open.
- Official-source provider logo files are not verified/bundled; labels remain text-only.
- Real provider verification/secrets management, live Telegram/Discord/WhatsApp adapters, cross-device/offline sync, and the unified `notx start` CLI flow are incomplete.
- Physical Android/Termux validation, native Obscura checks outside CI, live-provider testing, accessibility/security review and packaging/install acceptance remain outstanding.
- Web CI is automated evidence only; it does not replace device or operator acceptance.


## 16. Agent-managed Obscura readiness integration — 2026-12-09

This section supersedes the older CDP-only readiness description and the earlier dated statement that Obscura browser-tool dispatch had not yet been implemented.

### Current implementation

- [x] NotX Agent PR #17 implements Obscura v0.2.8 as a per-objective local stdio MCP session. It does not expose a browser MCP HTTP port and does not use Chromium as a fallback.
- [x] Agent browser tools are absent from Standard access. They require Custom access with an explicit `web` grant or Full access. Mutating browser actions (click, fill, type and key) require high-risk approval.
- [x] Agent candidate adds authenticated `GET /v1/browser/status`. It reports the verified engine/version separately from whether the current access profile exposes browser tools; it does not start the engine or return filesystem paths.
- [x] Web bridge forwards the exact browser-readiness GET route to the authenticated local Agent.
- [x] Integrations now queries the Agent endpoint and distinguishes ready, installed-but-disabled, missing Obscura, older Agent API and disconnected Agent states. It no longer treats an arbitrary local CDP response as Agent readiness.
- [x] Browser smoke now checks that Integrations uses the authenticated Agent route and receives a positive readiness response from the mock Agent.
- [x] Agent Actions run [#729](https://github.com/TheNotXDev/NotX-Agent/actions/runs/48257030705) passed **10/10 jobs** on exact commit `1eb3b1ea438f39ce687206d8b6307800ed25853e`, including the live Obscura MCP smoke and Ubuntu/Windows/macOS Python matrix.
- [ ] Agent browser-readiness HTTP route, its gateway test and final API documentation are later commits. Exact-head Agent run #732 is queued; do not call that updated Agent head verified until the run completes.
- [ ] Web's updated browser-readiness client and bridge test are in the latest branch. Exact-head Web run #239 is still running; verify all five jobs before marking the integration CI-accepted.

### Remaining product blockers

- Agent PR #17 and its V1 integration base chain are still draft/unmerged; Agent `main` has not gained these routes yet.
- The browser readiness endpoint verifies the executable and permission profile, not that every user's website/task succeeds. Native Windows/macOS Obscura task acceptance remains open; physical Android/Termux has no official Obscura v0.2.8 archive and remains unsupported.
- Web browser storage, text attachments and workspace JSON backups remain plaintext. Encryption, key management and threat-model review are not implemented.
- The two exact owner-provided mascot WebP originals are hash-verified but not bundled in this repository; the hero banner remains remotely hosted.
- Official-source provider logos, live provider verification, secure provider credential UX, and live Telegram/Discord/WhatsApp adapters remain incomplete.
- Unified `notx start`, real device testing, manual accessibility/security testing, and operator acceptance remain open.

Passing CI does not make the project production-complete. Keep Web PR #1 and Agent PR #17 in Draft until the exact-head workflows, V1 base-chain review, owner-asset bundling and remaining production acceptance gates are resolved.
