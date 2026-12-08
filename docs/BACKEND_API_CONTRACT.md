# NotX Agent Local API Contract

## Confirmed current endpoints

The connected TheNotXDev/NotX-Agent main branch was inspected directly.

| Agent route | Method | Authentication | Behaviour |
|---|---|---|---|
| /health | GET | No bearer token in current implementation | Returns a JSON status with agent NotX |
| /v1/chat/completions | POST | Authorization: Bearer gateway token | Accepts a JSON object with messages array; returns OpenAI-compatible choices[0].message.content |

The chat route validates message count/content sizes, requires a non-empty user message, calls the Agent respond() function and checks the persistent emergency-stop marker before inference. The Agent gateway is localhost-only and is started with notx gateway --host 127.0.0.1 --port 8765. Its token is generated/stored by NotX Agent in its own private config and printed at startup.

## Current NotX Web bridge

server.py binds only to 127.0.0.1. It proxies only these same-origin routes:
- GET /api/agent/health
- POST /api/agent/v1/chat/completions

The bridge target host is fixed to 127.0.0.1; only its port is configurable. It forwards bearer tokens only in-memory per request, never logs them, and never writes them to storage. It enforces request/response size limits and a finite upstream timeout. Non-allow-listed API routes are rejected.

## Current request shape

    {
      "messages": [
        {"role": "user", "content": "Describe the objective"},
        {"role": "assistant", "content": "Previous Agent reply"},
        {"role": "user", "content": "Follow-up"}
      ]
    }

The current Agent gateway supports system, user, and assistant roles, but the Web bridge sends only user/assistant conversation history. The Agent itself adds its system prompt, local notes and provider configuration.

## Not exposed by the current Agent API

There are no confirmed HTTP routes yet for projects, stored conversations, attachments, runs, task events, approvals, explicit cancellation, tool listing/execution, provider configuration, or Telegram/Discord/WhatsApp setup. The Web UI must not claim those functions are live. Keep those views local/draft/unavailable until matching Agent endpoints and contract tests are implemented.

## Security

Provider API keys stay within the Agent runtime and its private configuration. Never pass provider keys through the browser. Keep the Agent bearer token in page memory, clear it on refresh/disconnect, and do not use localStorage/sessionStorage for it. The localhost bridge must not bind to LAN or public interfaces in this prototype.
