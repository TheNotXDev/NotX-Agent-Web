# NotX Agent Local API Contract (Proposal)

This is a proposed integration boundary, not an implemented or approved runtime API. Confirm exact endpoint names and schemas against NotX Agent before enabling live mode.

## Transport and security

- Bind to loopback by default.
- Require a short-lived pairing/session credential for browser clients.
- Use strict origin checks, CSRF protection where cookie sessions are used, and explicit CORS allow-listing.
- Never expose raw provider keys or bot tokens to browser JavaScript.
- Keep secrets in the Agent's secure backend store and pass references, not secret values, between components.
- For remote use, prefer a private network tunnel and authenticated TLS; do not expose an unauthenticated agent port.

## Proposed resource groups

| Resource | Purpose |
|---|---|
| GET /api/v1/health | Runtime readiness and API version |
| GET /api/v1/workspaces | List allowed workspaces |
| GET /api/v1/projects | List/create projects |
| GET /api/v1/conversations | Search/list conversations |
| POST /api/v1/objectives | Submit an objective with idempotency key |
| GET /api/v1/runs/{run_id} | Read authoritative run status |
| POST /api/v1/runs/{run_id}/cancel | Request cancellation |
| POST /api/v1/runs/{run_id}/approvals | Approve/deny a permission request |
| GET /api/v1/providers | List provider/model metadata (no secrets) |
| GET /api/v1/permissions | Read effective permission scopes |

The paths above are examples for design discussion. They must not be called until a corresponding backend implementation exists.

## Objective payload (illustrative)

    {
      "workspace_id": "workspace-id",
      "project_id": "project-id",
      "conversation_id": "conversation-id",
      "objective": "Describe the desired outcome",
      "model_id": "provider-model-id",
      "idempotency_key": "client-generated-unique-value",
      "attachments": []
    }

## Run state model

Only the Agent can authoritatively report: queued, running, waiting_for_approval, succeeded, failed, cancelled. UI-local states may additionally include offline and unknown but must not pretend these are backend states.

## Streaming

Prefer authenticated server-sent events or WebSocket with reconnect cursor and explicit event sequence numbers. Events should include run ID, event ID, timestamp, status and safe payload. Redact secrets and sensitive tool arguments from events/logs.

## Compatibility gate

Before enabling live mode, document the actual NotX Agent route/schema/version, origin/auth model, event semantics, attachment transfer constraints, cancellation behaviour and error codes. Run contract tests against a real local Agent runtime.
