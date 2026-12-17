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

## Final acceptance review register

| Severity | Evidence and consequence | Remediation and verification |
| --- | --- | --- |
| High | Two simultaneous stale writer recoveries could both rely on the old PID and replace a new lock. | Serialize stale checks with exclusive directory creation. Validate the lock before probing. Tested competing recovery, invalid owner and live owner. |
| Medium | Decoding stripped a UTF-8 byte order mark during unrelated source edits. | Preserve source marks. A failing sample calculation passes after patching with exact BOM and CRLF preservation. |
| Medium | MCP discovery missed authorized tools on subsequent pages. | Limit to eight pages within the original deadline. Reject duplicate tools and cycling cursors. Tested an SDK 1.29.0 loopback FastMCP echo and controlled pagination. |
| Medium | Intel runtime, package installation and actual browser field interactions lacked coverage. | Native installation and cancellation tests, Intel Node 24 suite and approved Selenium test form passed at a1c9d34. No form submission. |
| Low | English-only intent cues missed some dependent tasks and sensitive requests. | Added Spanish and Hindi routing and tone fixtures. These checks inspect instructions, not model compliance. |

Reviewed the standalone engine, API, storage, tools, connectors, UI, launchers and package boundaries. Workspace data remains plaintext and commands have OS-user privileges. Only use trusted private folders. File publication needs hard links. Preserve recovery copies if patching stops partway. A crash during stale-lock recovery can leave writer.lock.recovery behind. Stop all instances, verify that no writer is active and preserve the workspace before removing an empty recovery directory.

The browser verifies the expected URL and snapshot text. A page controls its own contents. Never treat this as proof of a remote transaction. Delegation is sequential and tool-free, skills remain deterministic templates, and device access is limited to explicit browser capabilities. No comparative coding, universal language or model reliability claim. No external service delivery or independent external audit sign-off.

## Remaining environment checks

- **R01** In the private Termux home, install Node LTS, extract the checkout, run npm ci --ignore-scripts --offline and node tests/platform.mjs. Run node server.mjs --port 0 --files . --terminal . in a disposable folder containing the checkout. Open the printed private link, approve a sample file and /shell node --version, verify private storage, stop with Ctrl+C and restart to check persistence. Android may suspend background processes.
- **R03** Repeat the Linux workflow inside WSL2 on the Linux filesystem. Run npm test and npm run test:native, check Windows browser loopback access, cancellation and a local model response. Record the WSL and Node versions.
- **R05** On both iPhone and iPad use Safari over an authorized private loopback tunnel. Test login, rotation, software keyboard, touch approvals, cancellation, VoiceOver focus, reduced motion and reconnection. The device is a browser client.
- **R06** On a private VPS as a non-root user run npm ci --offline --ignore-scripts and node server.mjs --port 8787. Confirm with ss -ltn that the listener is limited to 127.0.0.1. On the client use ssh -N -L 127.0.0.1:8787:127.0.0.1:8787 user@host. Open the private link, check login isolation in a second browser profile and workspace separation with a named profile. Stop the process, confirm the port closes and close the tunnel. Never open an inbound application port.

## Internal security and reliability review

| Severity | Evidence | Remediation and retest |
| --- | --- | --- |
| High | A late Telegram poll could reach a resumed queue after emergency stop. | Abort active polling and sending on stop. The delayed fixture returned after resume and created zero runs. A service may still redeliver unacknowledged updates. |
| Medium | Telegram JSON parsing had no response byte bound. | Limit verification and polling to 512,000 bytes and ten updates. Oversized verification leaves the bot disconnected. |
| Medium | Truncated Ollama and filtered OpenAI messages could be accepted. Extra data could be processed after a stream terminator in the same chunk. | Fail incomplete replies and ignore trailing stream data. Covered with controlled responses. |
| Medium | A failed batch left all previously written files changed. | Attempt reverse-order content recovery using the installed digest. Failure injection verified restoration and preservation of an intervening change. No cross-file transaction or crash guarantee. |
| Medium | Active delegated requests lacked a cancellation regression. | Verified that cancelling the first request prevents the next two and discards late output. |

The separate review pass covered server identity, origin, session and permission checks, execution and retry budgets, storage, backup and recovery, shell environment and cancellation, source search and patching, MCP and Obscura, connector responses, scheduled and delegated execution, UI, launchers and packaging. Existing boundary fixtures were rerun. This is an internal review, not external certification. Recovery cannot invalidate data already sent or undo external side effects. Live service acceptance remains outstanding. Use only authorized test accounts and consented destinations. Keep credentials in local settings outside chat and source control.

For R01 and R03 start with `sh tests/device.sh` in the source checkout. Then follow the corresponding private browser and persistence steps above. For R05 use a physical iPhone and iPad. For R06 use a private authorized host. Record OS, runtime, commit and results without login URLs or credentials.

### Provider review

Qwen2.5 1.5B Instruct Q4_K_M via llama.cpp was tested locally with streaming enabled. Initial failures included extraneous punctuation, inappropriate tool selection on an exact Hindi request and missing calculator execution. Literal one-word requests now use an isolated prompt and require exact output. Explicit calculator requests require a successful calculation. For numeric-only confirmation the returned string must match the last successful calculator value. Regression tests cover extra text, substitution and contradictory answers. These checks do not establish that the model always chose the right expression. More general English and Hindi style probes yielded different wording but inconsistent wit and some irrelevant Hindi output. Keep personality and autonomous planning acceptance open.

## Saved provider review

| Severity | Evidence | Disposition |
| --- | --- | --- |
| High | Two profiles with the same backend URL and model could have shared thread context under URL-only matching. | Saved accounts use separate random history scopes. Replacing or clearing a key rotates the scope. Two identical destinations with distinct credentials passed the isolation test. |
| High | A JSON escape in a proposed tool input could survive raw model text filtering and decode into a credential. | Check decoded inputs and plan items before storing or requesting approval. Synthetic escaped secret rejected on disk and in state. |
| Medium | Switching in another tab could change where a prepared request was sent. | Bind browser submissions to a destination digest. Block changes during runs, approvals, schedules and probes. Reject stale reviews. |
| Medium | Generic streaming usage handling overwrote native Claude input counts. | Separate native stream usage processing and assert both token counts. |

Saved settings are plaintext profile metadata. Keys exist in process memory only, passed from a masked input over authenticated loopback. Session keys are excluded from settings, browser state, exports, backups, process arguments and child environment configuration. Storage validation restricts saved fields. Browser extensions, password managers, OS memory dumps, a compromised endpoint and other software under the same user are outside this guarantee. Never put secrets in endpoints, labels, model names or chat. Exact-value filtering is a safeguard, not a general secret classifier. The legacy .env remains plaintext. A deleted session key does not revoke the provider's original credential.

Eight isolated synthetic accounts exercised authentication, shared destinations, stale reviews, error handling, replacement, deletion, restart and discovery. Packaged Chromium exercised four synthetic providers and a reviewed command with output checked against the running Node executable. No live paid service credentials or delivery were used. Native streaming and compatible-mode fixtures do not establish live model support across vendors.


## Windows setup and browser connections

The Windows x64 installer is a development preview. It installs in the current user's Local AppData, packages the official checksum-pinned Node binary and license, and runs the application check before presenting the launch choice. It does not install a service or a login task. Start menu entries carry only the server path and launch flags. Chrome receives the runtime-generated private URL directly. This URL may be visible to a local process observer. Default-browser fallback, SmartScreen prompts and the appearance of the interactive wizard require a real desktop check.

| Boundary | Control and remaining limit |
| --- | --- |
| Installation | An explicit file list excludes profiles, environment secrets and the checkout. The installer refuses an existing installation. Uninstall removes known program files and preserves the separate profile. Check the digest of the unsigned artifact. |
| Local server | Loopback binding, host and origin checks, private login and same-origin session cookies remain enabled. Only the authorized session can stream or seek through the bundled MP4. Static fonts are served from disk. |
| Keys | Browser-entered credentials live in the server process. Keep browser extensions, OS access and clipboard history in mind. Environment credentials are managed separately. Keys are never part of the installer. |
| Telegram | The optional three-minute private-message lookup checks the latest matching code among up to 100 pending updates. It returns only the numeric ID. A separate user action verifies the bot and starts polling. Webhooks and other pollers can interfere. |
| Discord | Channel posts require approval. Optional direct replies use the direct-messages intent, a fixed verified owner, private channel verification, a prefix, deduplication and rate limits. An active session ends on stop or model change. Remote requests cannot read notes, access files, invoke the shell or chain connectors. |
| WhatsApp Business | Server-side verification checks the sender number through Meta. The operator must confirm consent and the 24-hour customer window. Only approved outbound text is supported. Delivery and inbound webhook handling remain outside this client. |
| Verification | The Node, browser and integration suites use controlled transports for network services. Test with dedicated authorized accounts before any live-service claim. No hosted model, Telegram, Discord or WhatsApp acceptance gate changes solely from these fixtures. |

The first installer candidate `9f4f5f59c20a` passed both PR workflows after retrying hosted macOS runner capacity cancellations. [Windows setup check](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/49904605142/job/153800811106) exercised the native installer, bundled runtime, login, origin, clean uninstall and separate profile. The release candidate also needs a successful run for its own revision, including both Start menu shortcuts and the isolated package. Interactive testing on the operator's physical computer and code signing remain separate.
