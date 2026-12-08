# NotX Web Architecture

## Product boundary

NotX Web is a browser-based operator interface. NotX Agent remains a separate runtime project. The frontend must not import Agent source code, duplicate its runtime, or assume browser JavaScript is trusted.

## Local runtime flow

Browser on 127.0.0.1:8787 -> server.py same-origin bridge -> fixed loopback target 127.0.0.1:8765 -> authenticated NotX Agent gateway -> Agent respond() -> configured provider adapter.

The bridge exposes only:
- GET /api/agent/health -> Agent GET /health.
- POST /api/agent/v1/chat/completions -> Agent POST /v1/chat/completions.

It cannot forward arbitrary hosts, arbitrary paths, filesystem requests, shell commands or non-chat API requests. It binds to loopback only. The user supplies the Agent bearer token in the UI; the page keeps it in volatile memory and sends it only to the same-origin bridge. The bridge forwards it as the Agent gateway Authorization header and never logs or persists it.

The confirmed Agent gateway currently supports a health route and an OpenAI-compatible chat-completion route. It does not currently expose full projects, conversation storage, attachments, runs, approvals, tools, provider-management or messaging-integration APIs.

## Current prototype architecture

- index.html: responsive interface, local demo records and UI state.
- server.py: loopback-only static server and strict local Agent proxy.
- docs/: design/architecture/API contracts and provenance.
- tests/: static checks, Python bridge tests and Playwright browser acceptance.

## Data ownership

The Agent runtime is the source of truth for model configuration, provider keys, permissions, tool execution and emergency stop. The browser stores only local UI state/conversation transcript records. Browser storage is not encrypted or durable. The Agent stores provider keys in its own private NotX config directory.

## Security constraints

- Bind Web server and Agent gateway to loopback only.
- Do not put provider keys into the frontend.
- Agent bearer token is volatile page memory only; refresh clears it.
- Server forwards only the two fixed Agent gateway routes on loopback.
- Never log request bodies or Authorization headers.
- Enforce bounded request/response sizes and timeouts.
- Agent gateway itself authenticates requests and enforces emergency stop/provider state.
- For remote/VPS use, this prototype is not ready for public exposure; it needs an explicit authenticated private-network deployment design.

## Reliability and failure semantics

The UI distinguishes gateway reachability from successful authentication. A successful health check proves the gateway is listening, not that the pasted token is valid; token validity is confirmed only after the first chat request. Provider-not-configured, bad-token, emergency-stop and gateway-offline responses remain visible as request failures, not fake success.

Run states, approvals and stop confirmation must be sourced from the Agent runtime before the UI can claim task execution or cancellation.
