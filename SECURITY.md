# Security and privacy

NotX Agent Web is a development preview intended for trusted, private local use. No external security certification is claimed.

## Supported scope

Report issues against the current Node.js implementation on main or the active development branch. Include the commit SHA, Node version, operating system, affected component and a minimal reproduction using synthetic data. The older Python bridge is separate compatibility code in this repository and is not required by the Node runtime.

## Responsible reporting

Use GitHub's private vulnerability reporting option if the repository enables it. If it is unavailable, open a brief issue asking the maintainer for a private reporting channel; do not include sensitive exploit details, secrets or user data in a public issue. Do not test other people's machines, accounts or services without permission.

## Operator guidance

- Keep the service bound to loopback and protect the private launch URL and session.
- Use separate OS accounts for untrusted users. Profiles are application-data separation, not an OS security boundary.
- Keep API keys and bot credentials out of chat, URLs, logs, screenshots and Git. Saved-provider keys are session-only; legacy .env secrets require private file permissions.
- Review commands, file changes, destinations and returned data before approving or forwarding. The optional shell runs with the OS user's permissions, without an OS sandbox.
- Treat model responses, imported documents and web content as untrusted. Verify results independently.
- Workspace history is plaintext. Encrypted backup archives are separate. Never expose the service directly to the public internet.
- Strict local-only mode disables external connectors and terminal access; a separate local model server may still use networking.
- If a credential may have been exposed, revoke or rotate it at its issuer.

See [release review](docs/RELEASE_REVIEW.md) for tested controls, residual risks and remaining acceptance gates.


## Windows preview and messaging

Download the installer from a trusted successful build. It is unsigned. Check the SHA-256 against the trusted manifest. The server runs as your Windows user and prints a reusable private link until shutdown. Keep the console, browser session and OS account private. Use the **Local only** shortcut or `--local-only` to disable external model and integration traffic, browser automation, MCP and terminal capabilities. Local data remains plaintext. External links and third-party model software are independent of the server's network policy.

Telegram accepts private requests from one configured owner. The optional lookup requires a recent pairing message. Discord private replies require a separate opt-in and a verified one-to-one chat with the configured owner. Use dedicated bots. Text sent through a bot can be retained by the service and your local history. Model questions can go to the configured provider. Never use these chats to transfer credentials. Each channel post and WhatsApp Business reply needs separate local review. Check the destination every time. Stop cancels pending work, but a third party may have already received an in-flight request.
