# NotX Agent Web progress

**Current status** — [Current package acceptance](#current-package-acceptance). All earlier sections record historical checkpoints.

The standalone Windows and messaging work is tracked in [PR #5](https://github.com/TheNotXDev/NotX-Agent-Web/pull/5). See the [latest checkpoints](#windows-and-local-workspace-checkpoints) and the exact revision in [Actions](https://github.com/TheNotXDev/NotX-Agent-Web/actions). The earlier feature-branch notes below are historical.

## P02 — VERIFIED_COMPLETE

Verified commit `08711fbae606b538c4f9e2764b812d96a42d44fc`. P01 is the previously completed prerequisite. Require bounded tool and model execution, retries, approval pauses, cancellation, timeout and slot recovery tests, plus all 32 CI jobs including both distributions before P03.

### Verification at this candidate

Linux, Node 24.22.3 and Python 3.12.14

- `npm test` passed 36/36 with no skips, UI syntax, static checks and protected workspace checks.
- `node server.mjs --check` passed with model off.
- `python -m unittest discover -s tests -p "test_*.py" -v` passed 30/30.
- `CHROME_BIN=/usr/bin/chromium python tests/browser_node.py` passed at widths 320, 390, 768, 1024 and 1440.
- Unpacked `npm pack --offline --ignore-scripts` outside the checkout. Both `node server.mjs --check` and `node bin/notx-web.mjs start --check` passed. Repeated the five Chromium viewport tests against the unpacked app. All passed.

GitHub Actions runs for this head

| Event | Checks | Local Node workspace |
| --- | --- | --- |
| Push | 49577346680 | 49577346775 |
| PR | 49577370305 | 49577370049 |

Checkout logs show the push head above and GitHub's test merge `901fc20ff96c2cdbb8887ccc0beda41c67700b66` for the PR. Original macOS cancellations 152658921817, 152659005799 and 152659005551 had no steps and log retrieval returned HTTP 404 BlobNotFound. Cause unknown. Retried only these three jobs once each. PR native Obscura 152742690685 and Node 24 152742789414 passed, releasing distribution 152743053902 which passed. Distribution artifacts 16897819741 (push) and 16909147445 (PR).

Push native Obscura 152742648498 passed. All four workflows completed successfully with 32/32 jobs passing. No runner or test changes. Retain macOS ARM and Intel coverage.

## Queue

P01 VERIFIED_COMPLETE per prior checkpoint. All remaining work is tracked by package below.


## P03 — IMPLEMENTED

P03 requires verified P02. Acceptance requires structured dependencies, visible milestones, step status, revision and failure recovery within existing run budgets. Recheck CI for each new head.

The executor builds a serial plan incrementally for the one-tool protocol. Dependencies point to completed steps. Recovery creates a new revision and retains the failure. Proposals never authorize work. Local npm test passed 38/38, including recovery and approval state tests, and Chromium passed 320 and 390 px before timing out waiting for approval at 768 px. The original pass entry was premature. Next is N01.

The unchanged Chromium retry passed at all five widths. Added assertions for completed calculation and pending approval milestones. The stronger suite also passed all five widths. The original timeout remains unexplained. GitHub runs for b77a0d1 are 49603271261, 49603271370, 49603290867 and 49603290913. Do not transfer results to later commits.

## N01 — IMPLEMENTED

Requires P03. Local deterministic arithmetic and word counts avoid inference. Other turns use direct or multi-step instructions based on request structure. English intent patterns are heuristic. Existing explicit commands retain permission checks. npm test passed 39/39 including a no-provider-call assertion. Next is N02.

## N02 — IMPLEMENTED

Requires N01. Settings stores enumerated tone, response detail and sarcasm independently of permissions. Serious English cues and tool failures suppress sarcasm in model instructions. Provider compliance remains unverified with a real model. Corrected sensitive prompt wording. One concurrent run encountered fsync EIO in temporary storage. Fresh probes succeeded, sequential npm test passed 40/40, Chromium passed at all five widths including style changes. Next is P06.

## P06 — IMPLEMENTED

Requires P03 and N01. Prior turns are filtered by thread, project, source, endpoint, model and privacy. Up to eight ranked pairs share 12,000 characters. Tool observations have a separate 32,000 character cap. Older constraints are selected heuristically and can be omitted at capacity. npm test passed 41/41. Next is P07.

## P07 — IMPLEMENTED

Requires P06. Reused project notes and per-request model sharing approval. Added versioned edits and deletes bound to project and guarded during active runs. npm test passed 42/42 including persisted retrieval, isolation and conflicts. Chromium passed all five widths including note editing. Deleting notes cannot erase earlier shared copies. Next is P16.

## P16 — IMPLEMENTED

Centralized local tool permission checks, added response headers and a 10-failure login limit per minute. Known credentials are rejected on browser text input and model API key echoes are discarded. This does not detect arbitrary secrets. npm test passed 44/44. Next is P15.

## P15 — IMPLEMENTED

Requires P16. Stopping aborts pending connection checks and pauses Telegram polling. Added a late verification regression covering immediate resume and scheduled work. npm test passed 45/45. Existing outbound messages cannot be recalled. Next is P04.

## P04 — IMPLEMENTED

Requires P15 and P16. Terminal now returns exit and signal metadata, marks truncated output, separates stream decoding and limits inherited variables. Commands still run as the user outside a sandbox. npm test passed 46/46 on Linux. Native checks pending. Next is P05.

## P05 — IMPLEMENTED

Requires P16. The explicit web /edit command previews before and after content, binds replacement to a reviewed digest and saves a private .bak copy. Only use trusted directories. Concurrent writers are unsupported. npm test passed 47/47. Chromium timed out before approval at 390 px. Instrumented rerun and the stronger suite asserting submission both passed five widths. Intermittent timeout remains under observation. Next is N05.

## N05 — IMPLEMENTED

Requires P05. Evaluated Git and ripgrep availability. Ctags was absent. A dependency-free bounded lexical scan works on non-Git folders, caches by file identity and marks probable symbols and imports. npm test passed 48/48 and focused indexing retest passed after adding line limits. Next is N06.

## N06 — IMPLEMENTED

Requires N05 and P05. The optional --patch capability handles short exact changes across existing top-level source and test files. Two decisions guard reading and writing. npm test passed 49/49 including traversal rejection and a two-file change. Multi-file replacement is not transactional. Real model code generation and regression quality remain unverified. Next is N17.

## N17 — IMPLEMENTED

Requires N06 and P04. Runtime records exit codes, recognized passing summaries and file verification separately from model text. Common unsupported English completion claims fail closed. This heuristic can misclassify quotations and cannot prove arbitrary claims or detect falsified command output. npm test passed 50/50. Next is N07.

## N07 — IMPLEMENTED

Requires P06. Limits for history, tool results and optional provider max_tokens are configurable. Duplicate previous goals are compacted and input characters measured. npm test passed 51/51. Provider cache savings and model routing have not been benchmarked. Next is N08.

## N08 — IMPLEMENTED

Requires N07. Runs reports measured tokens, cached tokens when provided, request counts, retries and successful response latency. Prices must be configured for estimates. Missing reports are counted separately. npm test passed 52/52. Next is N18.

## N18 — IMPLEMENTED

Requires P15, P16 and P03. Only unapproved initial proposals without private observations can request fresh review after restart on a matching destination. Previous IDs expire. Other interrupted actions require manual inspection. npm test passed 53/53, five Chromium widths passed and both isolated package checks passed. Next is P08.

## P08 — IMPLEMENTED

Requires P02. Added native Ollama chat alongside OpenAI-compatible chat with separate settings, validation and usage normalization. Existing JSON action contract remains enforced. npm test passed 54/54 including persisted adapter selection against a fixture. Next is P09.

## P09 — IMPLEMENTED

Requires P08. Verified llama.cpp build 13335 with SHA-256 checked SmolLM2-135M-Instruct Q4_K_M on Linux loopback. The original full agent prompt timed out and a capped attempt reached the limit. Answers-only mode passed node tests/local-model.mjs openai 18766 smol with 37 input and 82 output tokens. One-word instruction adherence failed. Do not claim this model can reliably use tools. npm test passed 55/55. Ollama is fixture-tested only. Next is N03.

## N03 — IMPLEMENTED

Requires P08. Optional SSE and NDJSON decoding validates completion markers. In-memory progress is available after reconnect and limited to character counts for tool-enabled or keyed models. The browser polls at 1.6 seconds so short streams may finish between polls. Corrected a fixture assertion that included a prior completed run. npm test passed 56/56. Live llama.cpp streaming reported 37 input, 62 output and 36 cached input tokens. Next is N04.

## N04 — IMPLEMENTED

Requires P08 and N18. When model setup is missing, web runs with zero actions and requests can resume once after explicit destination review. No automatic forwarding. npm test passed 57/57. Next is N09.

## N09 — VERIFIED_COMPLETE

Requires P16. Loopback Streamable HTTP JSON subset with allowlisted tools, explicit approval, cancellation, size and time bounds. npm test passed 58/58 including a protocol fixture. Subsequent acceptance checks include a real loopback SDK server. Next is N10.

## N10 — IMPLEMENTED

Requires P16. Settings manages schema 1 templates using calc, stats and brief only. No scripts or external installation. npm test passed 59/59 including permission and unsupported version cases. Next is N11.

## N11 — IMPLEMENTED

Requires P02, P16 and P08. Explicit /delegate uses two or three isolated, serial model calls limited to 512 output tokens each and sharing parent budgets. No tool dispatch or recursive delegation. npm test passed 60/60. Python passed 30/30. Isolated package checks and Chromium passed five widths. Next is P11. Phases A–C require final CI on a common head.

## P11 — IMPLEMENTED

Requires P15 and P14 storage primitives. Daily and weekly schedules are limited to 30 runs with an IANA zone. A successful run and its one successor commit atomically. Missed intervals coalesce, failures halt the series. npm test passed 61/61 including spring daylight saving and restart. Nonexistent or repeated local times need wider platform testing. Next is P12.

## P12 — IMPLEMENTED

Requires P06. Profile-scoped projects now track up to 50 tasks each, a prerequisite per task, progress and the latest 30 transitions. npm test passed 62/62 including cross-project rejection and dependent state changes. Next is P13.

## P13 — IMPLEMENTED

Requires P06 and P16. One validated short UTF-8 text attachment per immediate browser run, separated from commands. Model outputs for attachment requests cannot dispatch tools. Deletion removes the attachment only. npm test passed 63/63. Next is N12.

## N12 — IMPLEMENTED

Requires P16. Added explicit origin-reviewed Obscura 0.2.8 navigation, extraction and single-field interaction. npm test passed 64/64. Pinned binary verified by SHA-256. Controlled native loopback fixture verified navigation, fill, snapshot and shutdown. Public example.com via the Node client failed twice because Obscura rejected the environment proxy address. Production protections retained. Live Node public navigation subsequently passed in GitHub CI at 6c80524. See the recheck below. End-to-end form filling through the Node adapter remains unverified.

## N13 — IMPLEMENTED

Supported actions are user-initiated clipboard and file picker operations with stop checks and save verification. Browser automation passed all five widths with attachment isolation. Native picker and OS-specific controls remain unverified. No arbitrary desktop control. Next is N16.

## N16 — IMPLEMENTED

Requires P16. Server-side GitHub token, one configured repository, explicit browser approval and opt-in comments only. npm test passed 65/65. Connector tested with a fixture, no live comments sent. Next is P10.

## P10 — IMPLEMENTED

Requires P15 and P16. Telegram rate limits new goals while preserving stop and status. Local connector and skill commands cannot be forwarded. Eight focused Telegram and cancellation tests passed. No live bot configured. Next is N14.

## N14 — IMPLEMENTED

Requires P16. Explicit local outbound Discord messages, one channel, mentions disabled and a rate limit. Focused fixture passed. No live delivery or inbound bot tested. Next is N15.

## N15 — IMPLEMENTED

Requires P16. WhatsApp Business Cloud API text to a configured recipient with separate approval and an acceptance receipt. npm test passed 68/68 and Chromium passed five widths. All outbound integrations used controlled fixtures. No live messages or comments. No delivery or webhook claims. N12 public smoke remains blocked. Next is P14.

## P14 — IMPLEMENTED

Schema 1 retains legacy workspace shape and checks a SHA-256 digest. Legacy files migrate after structural checks. Checksums detect accidental changes only. npm test passed 69/69 including corrupt and unsupported snapshots. Recovery uses P17.

## P17 — IMPLEMENTED

Requires P14. Versioned AES-256-GCM backup with scrypt, no overwrite, stopped restore and no connection or checkpoint replay. Two focused migration and backup tests passed. Filesystem hard-link support is required. Next is P18.

## P18 — IMPLEMENTED

Runs now filters by active work, schedules, errors and plans, alongside usage and approvals. UI syntax and static checks passed. Browser checks grouped with N19.

## N19 — IMPLEMENTED

Requires P18. Setup includes project creation, provider setup and visibility of local permission options. Browser tests passed five widths including setup persistence and P18 attention filtering. Next is N20.

## N20 — IMPLEMENTED

Requires P16 and P08. NOTX_LOCAL_ONLY=1 prevents remote provider calls, shell, browser and integrations. Only literal loopback inference allowed, no redirects. The local model service and OS must be independently trusted. npm test passed 71/71 including zero remote requests in the fixture. Next is R08.

## R08 — IMPLEMENTED

Requires P07, P13 and P14. Project and conversation deletion prune drafts and attachment caches. UI explains retention limits. Four focused tests passed including on-disk removal and cross-project preservation. Next is R01.

## Platform checks

- R01 BLOCKED. Android Termux device unavailable. Added a portable platform check.
- R02 VERIFIED_COMPLETE for the Windows x64 CI scope at a1c9d34. See native acceptance evidence below.
- R03 BLOCKED. Linux x64 Node 24.22.3 passed sh -n start.sh and node tests/platform.mjs. WSL2 unavailable.
- R04 VERIFIED_COMPLETE for the ARM and Intel CI scope at a1c9d34. See native acceptance evidence below.
- R05 BLOCKED. Added dynamic viewport and safe area support. Chromium widths do not verify Safari or physical iOS devices.
- R06 BLOCKED. Documented SSH loopback deployment. Local origin, health and authentication checks passed. No independent VPS or SSH tunnel was tested.

Next is R07. All platform claims require evidence from the current candidate.

## R07 — IMPLEMENTED

Linux x64 Node 24.22.3. node tests/benchmark.mjs measured six simultaneous 40 ms provider fixture calls in 507 ms before queue wake-up on slot release and 200–206 ms in two subsequent samples. Startup 12–25 ms, local calculation median 11–12 ms, state after 20 turns about 18.7 KB and process RSS about 67 MiB. Small synthetic workload only. Next is R09.

## R09 — TESTING

Defensive review covered login, host and origin checks, sensitive tool approvals, credential handling, subprocess and provider boundaries, cancellation, backups and storage validation. Fixed known configured credentials persisting through local outputs and model echoes. Added regression checking disk and API. npm test passed 73/73. npm audit --omit=dev reported no package advisories and no third-party production dependencies. Further findings and release limits are recorded in docs/RELEASE_REVIEW.md. Next is R10.

## R10 — IMPLEMENTED

Added tests/distribution.sh for end-to-end archive extraction, loopback login, launch, close, package installation and binary invocation. Linux passed the script. Set NOTX_TEST_BROWSER=1 to include Chromium for the release candidate. Next is R11.

## R11 — IMPLEMENTED

Updated configuration, setup, schedules, approvals, backups, troubleshooting, platform limitations and verification instructions. Next is R12.

## R12 — IMPLEMENTED

Candidate version 0.3.0-rc.1. Offline npm ci and tests/distribution.sh passed on Linux including install and executable checks. No release or registry publication. Next is R13.

## R13 — IMPLEMENTED

Added mobile drawer keyboard focus and escape handling, accessible names, stronger contrast, mobile layout and selected navigation state. Screens reviewed at 375 and 1250 px. NOTX_TEST_BROWSER=1 CHROME_BIN=/usr/bin/chromium sh tests/distribution.sh passed 320, 390, 768, 1024 and 1440 px, installation, private health and shutdown on Linux x64. R11 and R12 documentation and packaging revisited.

## Release gate — BLOCKED

P02 is certified only at the head recorded above. Do not transfer results to this candidate. R09 is the primary package under final review. Final head, tests and CI should be read from Git and the corresponding Actions runs. Outstanding verification includes the latest native platform jobs, Termux, WSL2, iOS, VPS and service credentials. Keep PR #4 open. See docs/RELEASE_REVIEW.md.

### N12 and R09 recheck

At c4fb2fe71008a4a1e41bc914fbc878bce7c65dcb all 32 jobs passed (push 49720680785/49720680786, PR 49720685597/49720685625). Both distributions uploaded. After workspace recovery, compared all 57 tracked files against Git, reran 73 Node and 30 Python tests, Linux launcher and five Chromium widths successfully. Added a separate live public Node browser check to the pinned Linux workflow. Its local protocol fixture passed. Only a successful live job can establish public navigation.

### P05 follow-up

Verified staged bytes before publishing new files with exclusive hard links. Preserve owner execution on Unix replacements. Focused tests passed for malformed text, duplicate destinations, permissions and source patching. Hard link support is required for creation.

### R09 attachment review and P09 retest

Bound attachment submission to the reviewed model and origin and explicitly identify the attached file during resume. Initial validation-order regression fixed. npm test passed 75/75, Python passed 30/30 and distribution passed Linux startup, installation and five Chromium widths. Linux llama.cpp with SmolLM2 135M returned regular and streaming responses through the OpenAI-compatible answer-only path, with 82 and 62 output tokens and no retries. Both exceeded the requested one-word answer. This verifies transport and accounting only. Await fresh CI and the outstanding environments above.

### N12, R02, R04 and R09 evidence

Commit 6c8052435e11aad1ce429cc162dcc07a033aecf8 passed 32/32 jobs, push 49721479901 and 49721479920, PR 49721488157 and 49721488074. PR checkout ac34f81646be4ae9fd75d44c82ed05be45348727. Distribution artifacts 16964681584 and 16964681673. Both browser jobs passed the live Node approval, snapshot and isolation assertions with Obscura 0.2.8. Native launcher checks passed for Windows, Linux, Intel and ARM macOS. Intel ran the launcher and bridge subset, not the entire Node matrix.

R09 follow-up shares exact-value credential checks across web and session bot inputs. A fixture verifies that rejected credentials do not enter API state or the workspace file and ordinary messages still work. Local offline install, 76 Node tests, 30 Python tests, static and protected checks, isolated package startup and five Chromium widths passed. No live messaging. Verify fresh Actions runs for this change. Release remains blocked on the outstanding environments, service verification and review scope.

## Native platform acceptance

Rechecked 81f9eb6, all four workflows passed 32/32. R09 remains primary. Expanded R02/R04 to test package installation into a path containing spaces, launcher, private login, shutdown and terminal child cancellation. Added the full Intel Node 24 suite and an N12 live Selenium fixture field check without submission. Linux package and targeted cancellation checks passed. Await native and browser CI.

### Work-package reconciliation

a1c9d347af03a2f152093c4328e35e96ffd41742 passed 32/32 (49724014889, 49724014790, 49724021959, 49724021967). R02 and R04 cover native offline installations with spaces, platform launchers, application login, file replacement, backup, restore, cancellation, cleanup and shutdown. ARM and Windows ran Node 22/24 and Intel ran Node 24. Native Obscura checks passed. Linux public Node tests verified navigation and filling a Selenium demonstration field without submission. This supersedes the earlier N12 form gap.

N09 verified for the documented loopback JSON profile via Python MCP SDK 1.29.0 FastMCP echo plus approval, filtering, pagination and cursor rejection tests. No stdio, SSE-only or authenticated transport support. N01 and N02 now include Spanish and Hindi cues. N06 includes a failing sample test repaired by a source patch preserving BOM and CRLF. R09 review added stale-lock serialization and competing-recovery tests. See docs/RELEASE_REVIEW.md for limitations and device instructions.

| Status | Packages |
| --- | --- |
| VERIFIED_COMPLETE (5) | P01 P02 N09 R02 R04 |
| IMPLEMENTED (41) | P03 P04 P05 P06 P07 P08 P09 P10 P11 P12 P13 P14 P15 P16 P17 P18 N01 N02 N03 N04 N05 N06 N07 N08 N10 N11 N12 N13 N14 N15 N16 N17 N18 N19 N20 R07 R08 R10 R11 R12 R13 |
| TESTING (1) | R09 |
| BLOCKED (4) | R01 R03 R05 R06 |

R09 remains primary. The counts distinguish package evidence from release certification. Live delivery, stronger model evaluation, device checks and release-level review remain open. Verify each new head separately in Actions.

Local release candidate checks passed on Linux x64 Node 24.22.3. Offline install, 80 Node tests with zero skips, 30 Python tests, static, protected workspace, doctor, launcher, native install, benchmark, package and five Chromium widths including touch and rotation. npm audit reported zero production advisories. Inspected the 23 package paths. Regular and streaming SmolLM2 returned 82 and 62 tokens despite the one-word request. This remains transport evidence only.

## Current package acceptance

Release verification is BLOCKED. This table supersedes earlier package counts. The previous implementation milestone was 46/51 (90.20%). All packages have some implementation or acceptance work. Verification is 30/51 for the documented scope, with 13 implemented and eight blocked. Four live integration gates are now explicitly blocked alongside the four environment gates. R09 covers the internal review. External certification is neither implied nor required for that internal status.

Baseline d7abe0608ace15f0704348f8105bc0419b6b58e9 was rechecked at 32/32 via 49724543720, 49724543829, 49724550573 and 49724550599. Final-head evidence belongs to the corresponding commit's four Actions runs. Do not transfer baseline results.

Linux x64, Node 24.22.3. The isolated device command passed nine focused tests on this host. Chromium tested five widths including real text download and simulated picker verification and cancellation. An initial picker fixture invoked cancellation at setup. Corrected the test and reran the full distribution. A controlled failure on the second patch verified reverse recovery without overwriting intervening edits.

Live evaluation used llama.cpp on loopback, Qwen2.5-1.5B-Instruct Q4_K_M, SHA-256 6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e, temperature zero and seed 42. Initial model failures led to scoped prompt and verification changes. Final source evaluation passed exact English and Hindi words, plan and calculator dependency, recovery from a failed calculation, and active cancellation. Regular and streaming requests both returned five characters. Separate free-form style samples had weak Hindi relevance and inconsistent humor. A small fixed suite is not general intelligence evidence.

| Package | Status | Acceptance evidence or remaining gap |
| --- | --- | --- |
| P01 | VERIFIED_COMPLETE | Both event matrices plus native and distribution dependencies. |
| P02 | VERIFIED_COMPLETE | Monotonic time, bounded retries, stalled responses, stop and slot recovery. |
| P03 | IMPLEMENTED | Structured steps, revisions and dependencies pass fixtures. Real model recovery remains model-dependent. |
| P04 | VERIFIED_COMPLETE | Approval, denial, timeout, output cap, exit reporting and child cancellation on native runners. No OS sandbox. |
| P05 | VERIFIED_COMPLETE | Trusted text folders, containment, preview and digest, exclusive creation and verified backups. |
| P06 | VERIFIED_COMPLETE | Thread, provider and project filters, constraint compaction and bounded history tests. |
| P07 | VERIFIED_COMPLETE | Scoped consent, edit, persistence and deletion tested through API and browser. |
| P08 | IMPLEMENTED | Both adapters and probe fixtures. Automatic provider capability discovery remains limited. |
| P09 | IMPLEMENTED | Real llama.cpp local inference. Ollama coverage uses a fixture and lacks live capability verification. |
| P10 | BLOCKED | Missing authorized Telegram test bot and consenting owner. Owner filtering, rate limits, stop and polling tested locally. |
| P11 | VERIFIED_COMPLETE | Persistent bounded series, DST handling, one successor, restart and cancellation. |
| P12 | VERIFIED_COMPLETE | Project-scoped tasks, dependencies, transitions and history. Workspace association is logical within a profile. |
| P13 | VERIFIED_COMPLETE | UTF-8 upload validation, local analysis, destination review, isolation and deletion. |
| P14 | VERIFIED_COMPLETE | Migration, checksum, atomic writes, lock recovery and profile isolation. |
| P15 | VERIFIED_COMPLETE | Stop latch, scheduled cancellation, stale model, bot and delegation replies. External effects cannot be recalled. |
| P16 | VERIFIED_COMPLETE | Internal permission, origin, credential and least privilege checks within documented trust assumptions. |
| P17 | VERIFIED_COMPLETE | Versioned encrypted backup, authentication failure, connection exclusion, stopped restore and overwrite refusal. |
| P18 | IMPLEMENTED | Dashboard functions covered across five widths. Full interactive provider and live integration flows outstanding. |
| N01 | IMPLEMENTED | Direct local routing and multilingual complexity cues tested. No general strategy evaluator. |
| N02 | IMPLEMENTED | Tone controls, safety overrides and prompt isolation. Broader bilingual style consistency unverified. |
| N03 | VERIFIED_COMPLETE | Streaming progress, reconnect, premature cutoff, filtering, cancellation and real loopback stream. |
| N04 | VERIFIED_COMPLETE | Missing model guidance, local probe and single-use destination-bound resume. |
| N05 | VERIFIED_COMPLETE | Bounded lexical indexing, change detection, dependencies and symbols. No semantic resolution. |
| N06 | IMPLEMENTED | Two-file approval, regression repair, rollback and conflict preservation. Autonomous test generation and diagnosis remain limited. |
| N07 | VERIFIED_COMPLETE | Budgeted history, deduplication, compact observations, retries and provider-reported cached input. |
| N08 | VERIFIED_COMPLETE | Per-run counters, partial metering, latency and labeled price estimates. |
| N09 | VERIFIED_COMPLETE | Allowlisted loopback JSON MCP profile, SDK echo, size and cursor limits. |
| N10 | VERIFIED_COMPLETE | Schema 1 local templates only. Metadata, installation, compatibility, removal and fixed tool permissions. |
| N11 | IMPLEMENTED | Sequential isolated subtasks, budgets and cancellation verified. Semantic answer verification remains open. |
| N12 | VERIFIED_COMPLETE | Pinned Obscura approval, real snapshot and test field read-back, isolated output and controlled cancellation. |
| N13 | IMPLEMENTED | Actual text download and simulated save, verification and cancellation. Native picker and clipboard need interactive validation. |
| N14 | BLOCKED | Live owner and test bot pending. Controlled fixtures cover channel posts and opt-in private replies. |
| N15 | BLOCKED | Missing authorized WhatsApp Business test account and consenting recipient. Acceptance receipt fixture only. |
| N16 | BLOCKED | Missing scoped live app test configuration and authorized write target. Repository-pinned read and comment fixtures only. |
| N17 | IMPLEMENTED | Detects some unsupported claims using exit and file evidence. No general proof of goal completion. |
| N18 | VERIFIED_COMPLETE | Durable interruption, expired decisions, destination checks and no automatic side-effect replay. |
| N19 | IMPLEMENTED | Browser onboarding, profile setup and provider probes tested separately. Complete guided setup still needs operator validation. |
| N20 | VERIFIED_COMPLETE | Local-only mode disables shell and external adapters and enforces loopback provider routing. Provider networking is outside the app. |
| R01 | BLOCKED | Missing actual Android Termux. Device script passed on desktop Linux only. |
| R02 | VERIFIED_COMPLETE | Native Windows installation, paths, cancellation, backups, launcher, login and shutdown. |
| R03 | BLOCKED | Linux checks passed. Missing WSL2 and Windows browser forwarding test. |
| R04 | VERIFIED_COMPLETE | Native Intel Node 24 and ARM Node 22/24 checks with launcher, storage, shutdown and Obscura. |
| R05 | BLOCKED | Chromium touch and rotation passed. Missing physical iPhone and iPad Safari with VoiceOver and software keyboard. |
| R06 | BLOCKED | Loopback checks passed. Missing authorized private VPS and client SSH tunnel. |
| R07 | VERIFIED_COMPLETE | Startup, RSS, median, tail, state size and six-call workload measured. Previous queue optimization retained. |
| R08 | VERIFIED_COMPLETE | Run, project, memory and attachment removal, disk checks and retention warnings. |
| R09 | VERIFIED_COMPLETE | Internal defensive review and regression retest within authorized scope. No external certification. |
| R10 | IMPLEMENTED | Installed browser and API flows passed separately. Live integrated service workflows outstanding. |
| R11 | VERIFIED_COMPLETE | Standalone setup, platform limits, device reproduction, security, recovery and troubleshooting documented. |
| R12 | VERIFIED_COMPLETE | Offline package creation, contents inspection, isolated install and native startup. No publication. |
| R13 | IMPLEMENTED | Responsive, reduced motion, keyboard and touch tests passed. Physical accessibility and animation profiling incomplete. |

Local regression passed 88/88 Node and 30/30 Python tests, no skips, doctor, static and protected checks, offline install, native package, launcher, shutdown, and five packaged Chromium widths. Production audit returned zero advisories. Synthetic benchmark sample on this host measured 12 ms startup, 10.4 ms local median, 183 ms for six 40 ms fixture calls and 67.4 MiB RSS. See docs/RELEASE_REVIEW.md for residual risks and manual acceptance steps.

Native retest note. At beb8a9c macOS did not trigger the batch failure fixture because the temporary directory alias differed from its canonical path. Reproduced the failure on Linux using a symlinked TMPDIR. Compared against the patch root instead and retained every assertion. The alias reproduction and 88/88 local tests passed. Only the test and this tracker changed after the installed build check.

### Provider completion validation follow-up

Native Ollama now requires explicit boolean completion markers in regular JSON and streaming responses. Added regressions for absent, false and malformed markers, a premature stream and valid usage accounting. A focused Node 22.16.0 check using the extracted provider function reproduced two failures before the change and passed all four checks after it, including OpenAI compatibility. This is not a full checkout test.

The optional live model acceptance script now supports OpenAI-compatible and native Ollama endpoints in regular or streaming mode and checks the actual response media type. P08 and P09 remain IMPLEMENTED pending real provider acceptance. No live Ollama endpoint or full local checkout was available for this follow-up. Verify the updated candidate against the full CI matrix before claiming additional acceptance; the 30 verified, 13 implemented and eight blocked package counts are unchanged.

## Saved provider and credential acceptance

Baseline 3b3eb01263cdcb0cad1446eb1eb01acfdcd5f439 rechecked at 32/32 across 49728934095, 49728934026, 49728939889 and 49728940124. Added profile-scoped metadata, session credentials, explicit discovery and probes, manual model selection, history isolation and destination review. No implicit request on save or switch. Claude uses native Messages and Ollama retains native chat. Other presets use compatible chat endpoints.

Local Linux verification passed 94 Node tests including all 90 prior tests, 30 Python tests, native install, static and protected checks, doctor and the benchmark. The packaged app passed five Chromium widths, separate unauthenticated context rejection, four saved providers, natural-language fixture proposal, approved Node execution and reviewed result sharing. Eight independent credentials were exercised through controlled transports. Internal review details and residual risks are in docs/RELEASE_REVIEW.md.

The individual package table remains in effect. P08, P09, P18, N19 and R10 have additional evidence but live provider coverage is incomplete. The remaining 13 implemented packages and eight blocked packages retain their recorded gaps. Verified count remains 30/51. Release verification remains BLOCKED. Check Actions for the exact current candidate.


## Windows and local workspace checkpoints

Resume from the newest completed stage and the current Git revision. Record another checkpoint after meaningful work, before a long test run or handoff and before the context limit. When a reliable context meter is available, record progress about every ten percentage points, then at ten and five percent remaining. Otherwise use the milestones. Record what passed and what remains without tokens, launch links or personal data.

| Checkpoint | Revision | Evidence |
| --- | --- | --- |
| Session integrations | `29b08f2` | Credential isolation, consent and destination-bound review for Discord and WhatsApp Business. |
| Windows installer | `96a21e7` | Per-user setup, official Node archive verification, welcome and explicit browser launch. |
| Local client and film | `77b2fac`, `6cc9d83` | Responsive navigation, model selection, subtitles and byte ranges, plus browser fixtures for every connector. |
| First native verification | `9f4f5f5` | PR runs [49904605142](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/49904605142) and [49904605218](https://github.com/TheNotXDev/NotX-Agent-Web/actions/runs/49904605218) passed after a capacity retry. Windows checked setup, shortcut, refusal to overwrite, login, uninstall and profile retention. |
| Private Discord DMs | `1a1404b` | Optional owner-restricted chat, answer-only model, safe local tools, identity and channel checks, heartbeats, reconnect and stop tests. |
| Local only | `a6b6b97` | Windows shortcut and CLI option, browser environment allowlist, controlled tests for disabled services. |
| Telegram pairing | `f3c67ea` | Optional owner ID lookup from a private challenge, manual confirmation and offset isolation. |
| Interactive tour | `0955b24` | Sample work remains in the tab. Tour verified from 320 to 1920 px, with no non-local requests during navigation. Fixed pasting the private URL in a locked tab. |
| Provider setup | `bb2c380` | 107 passing Node tests, static and protected checks, isolated distribution and five Chromium widths. Service forms, private setup, model switching and sending used controlled fixtures. |

Before distributing a new build, verify the exact commit's Windows x64 job, both shortcuts, browser tests and the isolated package. This list supplements the acceptance register. It does not certify live providers, third-party delivery, an interactive Windows desktop, code signing or unrelated device platforms.
