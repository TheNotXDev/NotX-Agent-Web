> Historical web prototype documentation. For the standalone Node runtime, use [README](../README.md) and [release review](RELEASE_REVIEW.md).

# NotX Agent Local API Contract

## Agent main — confirmed baseline

The current `main` branch exposes:

| Route | Method | Behaviour |
|---|---|---|
| `/health` | GET | Unauthenticated liveness check |
| `/v1/chat/completions` | POST | Authenticated model chat; OpenAI-compatible response |

The baseline chat route calls the configured model response path. It does not dispatch registered tools or expose objective run lifecycle. It accepts at most 40 messages, with a 50,000-character per-message limit.

Start the Agent gateway on loopback:

```sh
notx gateway --host 127.0.0.1 --port 8765
```

The gateway token is generated and stored by NotX Agent. Keep it private.

## NotX Web local bridge

`server.py` binds only to loopback. Its allowlist includes:

- `GET /api/agent/health`
- `POST /api/agent/v1/chat/completions`
- `GET/POST/DELETE /api/agent/v1/conversations` and `GET /api/agent/v1/conversations/<id>`
- `POST /api/agent/v1/runs`
- `GET /api/agent/v1/runs`, `GET /api/agent/v1/runs/<id>`, and `GET /api/agent/v1/runs/<id>/events`
- `POST /api/agent/v1/runs/<id>/cancel`
- `GET /api/agent/v1/approvals` and `POST /api/agent/v1/approvals/<id>`
- `GET/POST /api/agent/v1/emergency-stop`
- `GET /api/browser/status` — read-only Obscura CDP health diagnostic

The bridge forwards the Agent bearer token only in-memory, never logs it, and never stores it. It validates Host and Origin, limits request sizes and upstream timeouts, and rejects unlisted routes. Obscura is started separately by the operator; the status endpoint does not start or control it.

## V1 integration candidate — Agent PR #17 (not merged)

The Agent feature branch `feature/web-local-api-v1`, based on the existing V1 integration candidate, now implements authenticated conversation CRUD and an asynchronous run API:

- `POST /v1/runs` (and compatibility alias `POST /v1/objectives`) — queue a project-scoped objective and persist the user message.
- `GET /v1/runs?project_id=...&limit=...` — list run history.
- `GET /v1/runs/<id>` and `GET /v1/runs/<id>/events?after_id=...` — inspect run state, result, tool outcomes and ordered events.
- `POST /v1/runs/<id>/cancel` — request cooperative cancellation.
- `GET /v1/approvals?run_id=...` and `POST /v1/approvals/<id>` — review and resolve pending operator approvals.
- Register Obscura v0.2.8 MCP browser tools per objective, with public-URL navigation, page snapshots, and high-risk approval for clicks and form/keyboard input.
- `GET/POST /v1/emergency-stop` — inspect and activate the persistent Emergency STOP latch.
- Conversation create/list/read/delete routes backed by the Agent's local SQLite store.

NotX Web now submits objectives as asynchronous runs, polls run state, displays pending approvals, supports run cancellation, and exposes Emergency STOP from the Runs view. These capabilities require the Agent PR and its V1 base integration to be reviewed and merged before they work against Agent `main`. On older Agent builds, Web falls back to the legacy chat-completions route; that fallback is model chat only, not autonomous tool execution or Agent-side durable history.

## Attachments and local data

The Web UI accepts plain-text files up to 32 KB and inserts their text into the objective. PDF, image and binary attachments are not supported by this API. Browser localStorage and exported workspace JSON are plaintext and are not encrypted. The Agent conversation database remains local to the Agent runtime. Provider API keys stay in Agent configuration; they must never be entered into Web storage.

## Still not implemented / verified

- Obscura tool registration and real browser actions through the Agent tool registry.
- Real provider connectivity verification from the Web UI and provider secret management.
- Live Telegram/Discord adapters and WhatsApp integration.
- Encrypted browser conversation cache and encrypted workspace exports.
- Native Android/Termux Obscura support; no official v0.2.8 Android archive exists.
- Physical Android/Termux and live provider acceptance tests.

Do not label these as complete until the Agent exposes the required APIs and the relevant integration tests pass.
