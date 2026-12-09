# NotX Agent Local API Contract

## Confirmed current endpoints on Agent main

The connected TheNotXDev/NotX-Agent main branch was inspected directly.

| Agent route | Method | Authentication | Behaviour |
|---|---|---|---|
| /health | GET | No bearer token in current implementation | Returns JSON status with agent NotX |
| /v1/chat/completions | POST | Authorization: Bearer gateway token | Accepts a JSON object with messages array; returns OpenAI-compatible choices[0].message.content |

The gateway accepts at most 40 messages per request and at most 50,000 characters per message. It requires a non-empty user message, calls Agent respond(), and checks the persistent emergency-stop marker before inference. The current respond() implementation calls providers.chat_completion() and returns the model output; it does not dispatch registered tools. It trims model context to 12 history messages and 50,000 history characters. NotX Web sends no more than 40 messages and rejects a new user message above 50,000 characters before forwarding.

Start the Agent gateway with:

    notx gateway --host 127.0.0.1 --port 8765

Its token is generated/stored by NotX Agent in its own private config and printed at startup.

## Current NotX Web bridge

server.py binds only to 127.0.0.1. It exposes only these same-origin routes:
- GET /api/agent/health — proxies Agent GET /health
- POST /api/agent/v1/chat/completions — proxies authenticated Agent POST /v1/chat/completions
- GET/POST/DELETE /api/agent/v1/conversations — allowlisted proxy for the pending V1 Agent conversation CRUD routes
- GET /api/agent/v1/conversations/<id> — proxies one conversation read
- GET /api/browser/status — read-only local health check against Obscura CDP GET /json/version on 127.0.0.1 (default port 9222). It reports whether an Obscura binary is discoverable and whether the configured loopback CDP endpoint responds with a Chrome-compatible version/WebSocket signature. This is a best-effort diagnostic, not process attestation: CDP version metadata does not prove that the responding process is the discovered Obscura binary. The operator must verify that Obscura is the process bound to that port. It does not launch, navigate, or control the browser.

The bridge target host is fixed to 127.0.0.1; only its port is configurable. It forwards bearer tokens only in-memory per request, never logs them, and never writes them to storage. It enforces request/response size limits, a finite upstream timeout, Host validation, and same-origin checks. Non-allow-listed API routes are rejected. Obscura is a separate headless browser engine; run it explicitly with `obscura serve --port 9222`. The Web status endpoint never starts it. The current Agent API has no browser-tool/MCP dispatch route, so the status card is diagnostic only and no objective can yet invoke Obscura through the Agent.

## Current request shape

    {
      "messages": [
        {"role": "user", "content": "Describe the objective"},
        {"role": "assistant", "content": "Previous model reply"},
        {"role": "user", "content": "Follow-up"}
      ]
    }

The current Agent gateway supports system, user and assistant roles. NotX Web sends user/assistant conversation history; the Agent adds its own system prompt and local saved notes.

## Text-file attachments

The Web UI accepts plain-text files up to 32 KB and inserts their text into the user message content. This keeps the current chat-completion API contract unchanged. PDF, image and binary attachments are not supported by the current gateway. Text attachment content is stored in the browser conversation record in localStorage; the prototype does not encrypt that data.

## V1 integration-candidate conversation API (PR #17 — not merged)
The same draft Agent branch also adds `POST /v1/objectives`, which runs through
the permission-enforced objective runtime and persists user/assistant turns in the
Agent's SQLite conversation store. NotX Web now calls this route first and stores
the returned Agent conversation ID. If an older Agent gateway returns 404, the
Web client falls back to the legacy `/v1/chat/completions` route; that fallback
does not provide objective-tool execution or Agent-side durable history.


A separate draft Agent PR adds the following authenticated routes on the
`feature/web-local-api-v1` branch, based on the existing V1 integration candidate:

- `POST /v1/conversations` — create a project-scoped conversation.
- `GET /v1/conversations?project_id=...&limit=...` — list conversations.
- `GET /v1/conversations/<id>` — read messages and metadata.
- `DELETE /v1/conversations/<id>` — explicitly delete one conversation.

The Web localhost bridge now has an allowlisted proxy for those routes. They are
not usable against Agent `main` until PR #17 and its base V1 integration work are
reviewed and merged. The Web client now prefers the persistent objective endpoint and Agent conversation deletion when the Agent ID is known. Local browser storage remains the workspace cache and legacy-chat fallback; the Agent-side API is unavailable until the draft Agent PR is merged.

## Not exposed by the current Agent API

There are no confirmed HTTP routes for:
- registered tool execution / objective-run orchestration
- run lifecycle events, run history or status
- explicit run cancellation / emergency-stop command
- permission approval requests
- projects and durable conversation storage
- binary file attachment transfer or document parsing
- provider/model configuration or live provider verification
- Telegram, Discord or WhatsApp setup/connection

The Web UI must not claim those functions are live. Keep those views local/draft/unavailable until corresponding Agent endpoints and contract tests exist.

## Security

Provider API keys stay within the Agent runtime and its private configuration. Never pass provider keys through the browser. Keep the Agent bearer token in page memory, clear it on refresh/disconnect, and do not use localStorage/sessionStorage for it. The localhost bridge must not bind to LAN or public interfaces.
