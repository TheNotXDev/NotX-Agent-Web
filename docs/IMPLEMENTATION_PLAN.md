# NotX Web — Implementation Plan

**Repository:** `TheNotXDev/NotX-Agent-Web`  
**Working branch:** `build/notx-web-foundation`  
**Base:** `main` at `756195f87154313e84c59677c29ae11fdb66e41b`  
**Product boundary:** NotX Web is a separate local-first interface. It must not be merged into or replace the NotX Agent repository.

## 1. Baseline audit

The repository was found in the connected GitHub account. The default branch `main` contains only a 16-byte `README.md`, one initial commit (2026-12-04), and no application code, assets, workflow files, or pull requests. The repository is public and the connected account has admin/push permission. Work therefore starts from a clean feature branch; `main` remains untouched until review.

Existing source material available outside the repository:
- Previous NotX Web standalone HTML and project ZIPs.
- A NotX Mascot Pose Pack containing 12 transparent PNG cutouts and a manifest.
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
- Branded entry / welcome state with one clear primary action.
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
- Provider configuration UI for API-compatible endpoint/base URL, model ID, display name, and temporary credential entry.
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
