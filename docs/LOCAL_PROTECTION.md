> Historical web prototype documentation. For the standalone Node runtime, use [README](../README.md) and [release review](RELEASE_REVIEW.md).

<!-- coderabbit-ai-generated:v1 -->

# Local workspace protection — verification candidate

## Operator steps

Use the installed Agent from a workspace you trust. `notx start --web /absolute/path/to/NotX-Agent-Web` runs the selected checkout’s Python server in the Agent process. Review that checkout first. Anyone who can change its server code can act with your OS permissions. The gateway uses 127.0.0.1:8765; open http://127.0.0.1:8787 and connect using the token from `notx gateway --show-token` in a private terminal. Do not paste that token into notes. Bare `notx start` still opens terminal chat. `sh start.sh` or `start.bat` still runs just Web.

Configure the local model in Agent with `notx model --provider local --name MODEL --base-url http://127.0.0.1:8080/v1` (use the server's port). Run `notx model --verify`. Settings → Models → Check Agent local model posts `{}` to `/api/agent/v1/provider/verify`. It checks only the saved keyless loopback model. A reply establishes connectivity, not answer correctness. Provider preferences are drafts. Hosted models require separate operator setup and spending approval. Telegram, Discord and WhatsApp are unavailable.

Close other tabs. Settings → Storage → Protect local workspace migrates the current browser record in place. Keep a unique long random passphrase in an independent password manager. Use Create protected backup with a separate passphrase and test a restore in a fresh browser profile. Import validates and asks before replacing the current workspace. Restoring into an unprotected workspace saves plaintext. Protect the destination first. Reload to lock; let pending writes finish before leaving. There is no escrow, reset or recovery without a passphrase and intact data. To rotate, restore a verified backup into a fresh protected profile, verify it and retire the old copy. Plaintext mode is the default for existing users and supports plaintext JSON exports.

## Threat model and format

Target: confidentiality and integrity of a copied protected localStorage record or protected JSON backup while locked. The `notx-protected-v1` envelope holds Base64 salt (16 bytes), IV (12 bytes) and AES-256-GCM ciphertext with 128-bit tag. PBKDF2-HMAC-SHA256 uses 600,000 iterations over the UTF-8 passphrase. Each backup and initial migration generate a fresh salt, each save a fresh IV. Authenticated context is `notx-protected-v1:local` or `notx-protected-v1:backup`. Key handles are non-extractable and held only in page memory. Backups do not contain a wrapped recovery key. The Agent database, configuration, downloaded files, previous plaintext, device backups, clipboard and browser history are outside this boundary.

This cannot protect a compromised origin, malicious extensions, an unlocked session, memory capture, offline guessing, rollback or deletion. Quota failure or closing a tab during an asynchronous save may lose recent edits. One writer only: there is no cross-tab transaction protocol. Avoid secrets in arbitrary text. The allowlist removes unknown credential fields, not private prose. The feature is pending independent security assessment. `node tests/protected-workspace.mjs` cross-checks the browser format using Node crypto; it does not confer production approval.