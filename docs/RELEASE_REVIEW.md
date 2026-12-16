# Node workspace release review

This is an internal defensive review of the feature branch. Release remains blocked pending full exact-head CI and platform validation. No independent third-party security sign-off has been obtained.

## Findings and remediation

| Severity | Finding | Disposition |
| --- | --- | --- |
| High | Known service credentials could be copied to run history from model or approved local output. | Reject configured values before storing and test both disk and API. Arbitrary personal secrets still require user review. |
| High | A session bot and the web service checked different sets of configured credentials. | Share the active token check and server credential filter. Fixture tests cover both input directions. |
| High | An in-flight Telegram verification could complete following stop and immediate resume. | Abort its controller on stop. A late-response test verifies it cannot reactivate. |
| High | Attachment text could become a local command when inserted as the objective. | Attachments are separate data with tool-free model handling. |
| Medium | A resumed request could include an unnamed attachment in the model confirmation. | Name the file, check the model and origin on submission and resume, and reject mismatched file confirmation. |
| Medium | Direct creation could expose partial file contents after a failed write. | Verify a staged file and publish with an exclusive hard link. A crash may leave a private temporary file. |
| Medium | Shell inherited unrelated process variables. | Restricted inherited names and tested an unrelated fixture variable. Shell commands still have full OS-user access. |
| Medium | Approval review could become stale during editing. | Bind replacement to the file digest and use a fresh decision ID. Trusted folders with no concurrent writers remain required. |
| Medium | Waiting jobs could remain idle until polling. | Wake the scheduler on successful completion. See the benchmark in PROGRESS.md. |
| Medium | Occasional local Chromium approval timeouts. | Instrumented retry and stronger submission checks passed. Cause unconfirmed. |
| Medium | Public Obscura operation in this environment. | Browser network protection rejects the managed proxy. Kept the restriction. Public navigation passed in both GitHub browser jobs at 6c80524. |

## Trust boundaries and residual risk

- Loopback, strict origin validation, private login and HttpOnly sessions protect the browser service. The launcher link can be reused until shutdown. The same OS account and other local software must be trusted. Do not publish this service directly.
- Run history and notes are plaintext. Encrypted backups are separate. The storage checksum detects accidental corruption. It is not an authentication mechanism. Manual file copies, service logs, external providers and recovery copies have independent retention.
- A model can propose actions. The server validates tool selections and explicit approvals. Secret checks are exact-value guards and cannot recognize every encoding. Untrusted pages and attachments need operator review. A model's wording is not proof of completion.
- The terminal has no OS sandbox. Local-only mode disables it and external connectors. Loopback inference may itself use the internet. Network isolation requires an independently trusted host and model server.
- Installation requires no third-party production npm packages. Native Obscura, model servers and test dependencies are separate components with independent update requirements.
- Fixtures cover external services without live credentials. No provider account, live bot delivery, physical mobile device or remote host is certified here.
