> Historical web prototype documentation. For the standalone Node runtime, use [README](../README.md) and [release review](RELEASE_REVIEW.md).

# NotX Web Architecture

## Product boundary

NotX Web is a browser-based operator interface. NotX Agent remains a separate runtime project. The frontend must not import Agent source code, duplicate its runtime, or assume browser JavaScript is trusted.

## Current local runtime flow

Browser on 127.0.0.1:8787 -> server.py same-origin bridge -> fixed loopback target 127.0.0.1:8765 -> authenticated NotX Agent gateway -> Agent respond() -> configured model provider chat_completion().

The bridge exposes only:
- GET /api/agent/health -> Agent GET /health.
- POST /api/agent/v1/chat/completions -> Agent POST /v1/chat/completions.

It cannot forward arbitrary hosts, arbitrary paths, filesystem requests, shell commands or non-chat API requests. It binds to loopback only and checks Host and Origin. The user supplies the Agent bearer token in the UI; the page keeps it in volatile memory and sends it only to the same-origin bridge. The bridge forwards it as the Agent gateway Authorization header and never logs or persists it.

**Important verified limitation:** the current Agent gateway route calls Agent respond(), which calls providers.chat_completion(). That path returns a model response; it does not dispatch registered tools. The current gateway does not expose run tracking, approvals, cancellation, tool execution, attachment transfer, provider configuration or messaging integrations. NotX Web must not claim those are live.

## Current prototype architecture

- index.html: responsive interface, six-stage onboarding, local CRUD and chat UI.
- server.py: loopback-only static server and strict local Agent proxy.
- start.sh / start.bat: local launchers.
- docs/: design, architecture, API contracts and provenance.
- tests/: static checks, Python bridge tests and Playwright browser acceptance.

## Data ownership

The Agent runtime is the source of truth for model configuration, provider keys, access policies and emergency stop. The browser stores local projects, conversations, knowledge notes, model metadata and plain-text attachment content in localStorage. A shared allow-list normalizer runs on startup, saves and backup restore; it drops unknown fields, credentials and unsafe provider endpoints. Duplicate resource IDs and invalid project references are rejected or excluded. Browser storage is not encrypted or durable. The Agent stores provider keys in its own private NotX config directory.

## Security constraints

- Bind Web server and Agent gateway to loopback only.
- Do not put provider keys into the frontend.
- Agent bearer token is volatile page memory only; refresh clears it.
- Server forwards only the two fixed Agent gateway routes on loopback.
- Reject untrusted Host headers and mismatched Origin headers.
- Serve a restrictive Content Security Policy: scripts, styles and network connections stay same-origin; the existing remote mascot image host is explicitly allowed for images only; objects, framing, and external form posts are blocked.
- Never log request bodies or Authorization headers.
- Enforce bounded request/response sizes and upstream timeouts.
- Agent gateway itself authenticates requests and enforces emergency-stop state.
- For remote/VPS use, this prototype is not ready for public exposure; it needs an explicit authenticated private-network deployment design.

## Attachments

The UI accepts plain-text formats only (TXT, MD, JSON, CSV, YAML, LOG and source-text formats) up to 32 KB. It places the selected text into the user message sent through the existing chat-completions API. It does not send a binary attachment and does not parse PDF/image files. Attachment text is persisted with the local conversation in browser storage, which is not encrypted.

## Persistence

Projects, conversations and knowledge notes use localStorage, scoped by project within one browser profile. This provides browser-local persistence and explicit deletion, but it is not encrypted, multi-user, multi-device or server-backed persistence. A production secure local vault and encrypted durable storage remain future work.

## Backup and restore

Workspace backups use a versioned JSON envelope. Restore validates version, size, record counts, IDs and project references; only non-secret allow-listed fields are restored. Unknown fields such as provider keys and bot tokens are discarded. Unsafe base URLs with credentials, query strings or fragments are discarded. Backups are plaintext and are not encrypted.

## Reliability and failure semantics

The UI distinguishes offline, gateway reachable and authenticated chat endpoint. Health proves the gateway is listening, not that the pasted token is valid; token validity is confirmed by the first chat request. Provider-not-configured, bad-token, emergency-stop and gateway-offline responses are visible as request failures.

The Runs view intentionally reports unavailable API capabilities. It does not invent queued, running, completed, failed or cancelled run records.
