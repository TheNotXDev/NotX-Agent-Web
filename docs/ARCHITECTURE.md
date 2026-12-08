# NotX Web Architecture

## Product boundary

NotX Web is a browser-based operator interface. NotX Agent remains a separate runtime project. The frontend must not import the Agent source tree, duplicate its runtime, or assume browser JavaScript is trusted.

## Current prototype architecture

- Static HTML/CSS/JavaScript application shell.
- A route/view controller for Overview, Chat, Projects, Knowledge, Runs, Providers, Integrations and Settings.
- A small state layer for non-secret UI preferences, conversations, projects, notes and model metadata.
- Local demo adapter that marks unavailable backend functions explicitly.
- Provider catalogue metadata is separate from provider branding links and configuration actions.

## Target runtime architecture (proposal, not implemented)

Browser UI → authenticated local API gateway → NotX Agent runtime → permission-gated tool registry → approved tools and provider adapters.

The browser must never execute shell commands, access arbitrary local files, or store provider/bot credentials. A local agent bridge should expose only a narrow, versioned API on loopback or private network. Remote/VPS usage should use private networking rather than exposing the agent directly to the public internet.

## Domain boundaries

- Workspace: project and user-scoped resources.
- Conversation: messages and attached-file metadata, scoped to one workspace.
- Objective / Run: request to the Agent; status is authoritative only when received from the runtime.
- Provider / Model: non-secret configuration metadata and capability declarations.
- Integration: bot/channel metadata and permission scopes.
- Permission: explicit operator approval and audit record.

## Data ownership

The Agent runtime is the source of truth for execution, durable conversations, attachments, access control, approvals, logs and secret references. Browser storage is only a temporary prototype store and must not be treated as encrypted or durable.

## Reliability and scaling

Start with a simple local deployment. Add queues, workers, caching, database replication, sharding or multiple services only after measured bottlenecks justify them. Use idempotency keys for objective submission, bounded queues/back-pressure for expensive tasks, explicit retry semantics and traceable run IDs.

## Failure semantics

The UI must distinguish offline, connecting, queued, running, waiting-for-approval, succeeded, failed, cancelled and unknown states. An absent backend status is unknown or offline, never succeeded. The emergency stop is only successful after the runtime confirms cancellation.
