# Contributing and reporting issues

NotX Agent Web is an independent local-first Node.js project in active development. Before contributing, check the project-wide license status in [README.md](README.md). Public visibility alone does not grant redistribution rights; do not assume that third-party assets may be relicensed.

## Bug reports and feedback

Share the expected and actual behavior, platform, Node version, commit SHA and a minimal reproduction using a disposable workspace. Remove API keys, private login links and personal data. Follow [SECURITY.md](SECURITY.md) for vulnerabilities rather than posting sensitive details publicly.

## Development

Use a branch and small, reviewable changes. Preserve the standalone architecture, localhost binding, explicit permission boundaries, cancellation and provider isolation. Never introduce a dependency on a separate NotX terminal product.

Run:

```sh
npm ci --offline --ignore-scripts --no-audit
npm run doctor
npm test
node tests/platform.mjs
npm run test:native
```

Use synthetic credentials and controlled endpoints for provider and integration fixtures. Live external service and device testing requires authorized accounts and environments. Add regression tests for defects. Keep UI status aligned with actual runtime state, avoid fake success indicators and do not claim support without evidence.

Record verification results and limitations in [PROGRESS.md](PROGRESS.md) and [docs/RELEASE_REVIEW.md](docs/RELEASE_REVIEW.md). A passing fixture does not establish live model acceptance. CI must be evaluated against the exact candidate commit. Do not weaken tests to obtain a passing result.
