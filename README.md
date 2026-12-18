<p align="center"><img src="assets/notx-readme-banner.webp" alt="NotX Web" width="780"></p>

# NotX Agent Web

**You set the goal. I'll find my path.**

NotX is an independent, local-first AI agent workspace. It brings a browser interface, configurable AI models, structured planning, approved local tools and execution history together in a single Node.js application. It is designed for people who want to move from a conversation to a concrete outcome while retaining control over local actions and data.

> **Development preview — 0.3.0-rc.1.** The Windows x64 setup is unsigned. Use a trusted build and check its SHA-256 before running it. The acceptance register currently records 30 of 51 packages verified within their documented scope, 13 implemented with acceptance still pending, and 8 blocked by external environments or accounts. See [progress](PROGRESS.md) and [release review](docs/RELEASE_REVIEW.md). The runtime snapshot at [1446a8a](https://github.com/TheNotXDev/NotX-Agent-Web/commit/1446a8a520cc749c5ecd09e33e99b6f508c3f7fa) passed all 32 push/PR CI jobs; the sampled Linux Node 22 job passed 94/94 Node tests. These are historical exact-commit results, not a claim that every live provider or device works.

[Windows setup](#windows-x64-setup) · [Quick start](#start) · [Installation guide](QUICKSTART-EN.md) · [Saved providers](#saved-providers) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [CI](https://github.com/TheNotXDev/NotX-Agent-Web/actions)

## What NotX does

| Capability | How it works |
| --- | --- |
| AI conversation and planning | Connect a supported model, submit an objective and review structured steps, tool proposals and results. Model compliance varies. |
| Provider selection | Save up to 16 provider configurations per local profile; select a model without automatically sending inference requests. Session API keys are not saved in workspace history. |
| Local productivity | Calculate, summarize text extractively, count text statistics, manage notes, projects and tasks without a model. |
| Approved tools | Optional trusted file access, source search and patching, terminal actions, browser navigation and allowlisted MCP calls. Review exact actions before approval. |
| Automation | Bounded runs, daily/weekly schedules while the server is available, cancellation and explicit review of interrupted work. |
| Integrations | Telegram, optional owner-only Discord DMs, reviewed Discord channel posts, WhatsApp Business replies and GitHub actions. Live account acceptance is pending. |
| Privacy and recovery | Loopback-only service, private session login, separate profiles, local history, encrypted backup/restore and optional strict local-only mode. |

## How it works

```mermaid
flowchart TD
    U["User enters an objective"] --> R["NotX local Node runtime"]
    R --> L["Built-in local action"]
    R --> M["Selected AI model"]
    M --> P["Answer or validated tool proposal"]
    P --> A["Operator reviews required approval"]
    A --> T["Enabled local tool"]
    T --> V["Inspect actual result"]
    V --> H["Local run history"]
    L --> H
    P --> H
```

The browser is served by the same local Node process. No separate terminal product, hosted backend or shared cloud database is required. A compatible external model receives only the context selected for its requests; a local model server is optional and is not bundled. Approved actions are limited by enabled capabilities, runtime budgets and the operator's OS permissions. NotX does not provide arbitrary desktop control or a general OS sandbox. A model's claim of success must be checked against actual results.

## Supported environments

| Environment | Acceptance scope |
| --- | --- |
| Windows, macOS | Native CI launcher, installation and runtime checks passed on the tested versions. |
| Linux | Local and CI checks passed. |
| WSL2, Android Termux | Installation guidance available; actual environment acceptance pending. |
| iPhone / iPad | Private browser client, not a native runtime; physical-device acceptance pending. |
| Private VPS | Loopback and private SSH forwarding design; authorized remote-host acceptance pending. |

## Before you start

Use a trusted machine and a private workspace. The Windows setup bundles Node. Source and portable packages require Node.js 22.13 or newer. No model API key is required for the first offline run. Do not enter secrets in conversations or share the private launch URL. Start with read-only or built-in actions and enable optional access only when needed.

## Start

### Windows x64 setup

1. Choose a successful **main** run of [Local Node workspace](https://github.com/TheNotXDev/NotX-Agent-Web/actions/workflows/node-web.yml?query=branch%3Amain). Download **NotX-Windows-x64** from Artifacts and extract it. GitHub may require sign-in. The artifact contains the setup and its SHA-256 file.
2. In PowerShell, run `Get-FileHash .\NotX-Agent-Web-*-win-x64.exe -Algorithm SHA256`. Compare the result with the matching `.sha256` file from the trusted build. This preview has no code-signing certificate. A matching digest only confirms file integrity.
3. Open the installer. It installs for this Windows user in `%LOCALAPPDATA%\Programs\NotX Agent Web` without requiring an administrator, separate runtime or background service. The finish screen reports **100% complete** after the local check and registration succeed.
4. Select **Run NotX** and finish. The console prints a private URL. Chrome opens if detected, with the Windows default browser as a fallback. If the browser stays closed, paste the full printed link into Chrome on this PC. Keep the console open.
5. Later, search the Start menu for **NotX Agent Web**. Choose **NotX Agent Web (Local only)** to disable remote models, messaging, terminal access and other external tools for that session. Close the current server first. Ctrl+C stops it.

**Upgrade or remove** through Windows Settings → Apps → Installed apps. Close NotX first. The uninstaller leaves your profile in `%USERPROFILE%\.notx-web` and preserves user-created files. If you added a private `.env` to the installation directory, move it to a safe location before reinstalling. Setup refuses to overwrite an existing folder, shortcut or installation.

### Start from source

Install Node.js 22.13+ (22 or 24 LTS recommended). Download and extract this repository, open a terminal in the extracted folder and run

```sh
node server.mjs
```

Open the **entire private link** printed in that terminal on the same machine. It contains a random login fragment. Do not share it, screenshot it or put it in a service log. The page clears the fragment. Private API calls need both an HttpOnly cookie and a separate proof stored for this app's exact browser origin (including its port). This keeps signed-in tabs and the tour working without putting the proof in a URL. With local storage disabled, reopen the private link after a reload or in a new tab. Restarting the server invalidates the link, cookie and proof. Keep the terminal open. Press Ctrl+C to shut down.

- **Windows** — double-click `start.bat` to open the private link, or use `node server.mjs --open` in PowerShell.
- **Linux and macOS** — `sh start.sh` or `npm start`.
- **Android / Termux** — use Termux's private home directory. Install Node with `pkg install nodejs-lts git`, verify `node -v`, then use the commands below. Open the printed link in the Android browser. Android can suspend background processes. The Python Obscura binary is not needed.
- **VPS** — run the same server as an ordinary user over SSH. On your client use `ssh -N -L 127.0.0.1:8787:127.0.0.1:8787 user@your-vps` and open the link in your local browser. Files, processes and model connections belong to the VPS in this case. Do not expose the port to the internet.
- **Other phones** — a browser can use a private loopback tunnel to a machine running Node. No native iOS host or Android APK is included.

```sh
git clone https://github.com/TheNotXDev/NotX-Agent-Web.git
cd NotX-Agent-Web
node server.mjs
```

If port 8787 is busy use `node server.mjs --port 0`. Every computer can use the same loopback port independently. For a second profile on one machine choose a separate private NOTX_HOME_DIR and port.

### Optional command and separate profiles

In the extracted directory, run `npm install --global --offline --ignore-scripts .` if your npm prefix is user-writable. This adds `notx-web start` to your PATH without replacing an existing `notx` CLI. Keep the source folder if npm links to it. Otherwise continue using `node server.mjs` directly.

Start a separate profile with `node server.mjs --profile study` or `notx-web start --profile study`. Named profiles live under `~/.notx-web/profiles/study/`, use their own .env and workspace.json, and choose a free port automatically unless specified. They do not inherit the default model or bot credentials. Use names of 1–32 lower-case letters, digits, underscores or dashes starting with a letter or digit. Profiles separate application data. Anyone with the same OS account may be able to read the files.

## First offline run

Choose **Take a quick tour** on the welcome screen or in Settings. Try a sample edit, search notes and measure text without changing a real project. **Meet NotX** plays the 40-second *After Dark* film with optional English captions. The film, artwork and fonts are bundled and require no network service. The demo scenes illustrate the product. Check Runs for evidence of actual work.

Choose **Calculate** and enter `12 * (3 + 2)`. Check for 60 and expand the run history. Try `/save My launch checklist`, review the exact note, approve once, then use `/find launch`. Try `/brief` with a paragraph for extractive key sentences or `/stats` for counts. Attach one small UTF-8 file for an immediate model question, /stats or /brief. The clock schedules one run or 2–30 daily or weekly occurrences in your browser time zone. A failed or cancelled occurrence ends the series. A missed scheduled run starts on the next launch. Stop all cancels queued, active and scheduled work and persists across restarts. Resume enables new work only.

## Optional AI and internet

For multiple saved connections use the [Saved providers](#saved-providers) guide below. The following environment-variable setup is the legacy single-connection option.

Copy `.env.example` to `.env` and edit it locally. Restrict file access to your OS account. Restart after changes. No external requests are required by the default installation. A model is **not bundled**. For offline natural language work, install and start an OpenAI-compatible model server locally with its model weights downloaded. Set NOTX_API_BASE to its base URL ending in /v1, and NOTX_MODEL to its actual model name. The app appends /chat/completions. For a remote endpoint use HTTPS, add NOTX_API_KEY if required, and check provider costs. Choose Providers → Test connection. Each model turn can send the objective, inserted text, up to eight selected earlier completed turns and approved context. Use a new conversation when you want a clean context; the saved-provider system also scopes history by connection and model.

The model can answer directly or propose one tool at a time using a JSON object with name and input. NotX validates tool names, checks permissions and feeds back results and bounded errors. A run snapshots operator-configured budgets at first dispatch; tool actions (including requests awaiting approval), model requests (including retries) and active execution time are tracked across approval phases. Waiting for the operator does not consume active time or reset limits. Active time uses a monotonic process clock; stalled provider calls or response streams cannot hold an execution slot beyond the active timeout. Two runs can execute at once. A final model response is permitted after the last tool if model-request and time budgets remain. Completion still requires checking the actual result; a model answer is not proof of goal acceptance. Pending permissions expire on restart. The first unexecuted proposal may offer Request fresh review in the same workspace. Check all other interrupted actions for side effects before retrying.

Optional per-profile settings in `.env` (restart after changes):

| Setting | Default | Allowed range |
|---|---:|---:|
| `NOTX_MAX_TOOL_CALLS` | 12 | 1–32 |
| `NOTX_MAX_MODEL_RETRIES` | 2 | 0–3 |
| `NOTX_MAX_MODEL_CALLS` | tool limit + 1 + retry limit | 1–36 |
| `NOTX_MAX_ACTIVE_MS` | 120000 | 1000–600000 |

Retries apply only to transient HTTP inference responses (429, 502, 503, 504) with bounded backoff and retry budget. Longer provider retry requests stop the run rather than ignoring the provider. Retried requests may be billable. Tool side effects are never automatically retried; existing approval and review requirements still apply. On exhaustion NotX stops the run with a specific error. Cancellation cannot undo completed side effects or guarantee that a remote provider stops processing or billing an already dispatched request. Interrupted runs are not automatically resumed. Token counts depend on provider usage data. Check billing with the provider.

## Optional text files

Start with `node server.mjs --files .` from a trusted folder, replacing the dot with the folder you choose. Use `/list` or `/read checklist.md`. To create a text file, type the following in the objective box, using Shift+Enter for a new line on desktop.

```text
/create checklist.md
- Check the model
- Run a calculation
```

Operations require approval. Only regular UTF-8 .txt, .md, .csv and .json files directly in this directory are supported. No recursive scans or access to hidden files. Creation verifies a private temporary file before publishing it, requires hard link support and never overwrites. On Unix, replacements retain owner execution when set and remove group and other permissions. For local replacement use `/edit checklist.md` followed by a newline and the full new text. Approve reading first, then compare the old and new content before approving replacement. A changed snapshot requires a new review. A successful edit leaves a hidden .notx-UUID.bak file beside the original. Restore it manually in a trusted file manager. Protect and delete backups separately. Reading is limited to 24 KB and 12,000 characters. Creation uses the 6,000-character limit for objectives. Results of model-requested operations stay local until you review and share them. This option works without enabling shell access. Do not use a folder that untrusted users can modify.

## Terminal and installations

```sh
node server.mjs --terminal .
```

Choose your own working directory in place of the dot. Use `/shell node --version` to test. Direct commands and model-proposed commands both require explicit local approval. Read every command and path before approving. The shell uses your OS permissions and can access files beyond the starting directory. Use a limited account. Do not approve unknown scripts, requests for secrets or administrator access. Network package installations can run through approved commands if your machine is online. No unattended installs. Each command starts in the selected directory and has no interactive stdin. A direct /shell command ends the run. After a model-proposed command, inspect the result. **Finish locally** keeps it private. **Send and continue** passes only the text in the review box to the configured model. Remove secrets before sending. Output is capped at 32 KB and the saved result at 12,000 characters. A 60-second timeout applies. Cancellation attempts to stop the process tree but cannot roll back completed actions or guarantee detached descendants stop.

## Telegram

1. In [BotFather](https://t.me/BotFather), send `/newbot`. Use a dedicated bot without a webhook or another polling client. Keep its token private.
2. Choose **Integrations → Connect Telegram** and paste the token locally. Enter your personal numeric user ID if you know it. Otherwise expand **Find my Telegram ID**, send the displayed command in a private chat with your bot and choose **Find ID** within three minutes. The lookup checks up to 100 pending updates with Telegram and returns only the matching ID. It does not activate the bot.
3. Check the owner ID, then choose **Verify and connect**. Send `/help` or `/calc 8 * 7` to the bot. Only that owner's private chat can submit requests. Results go back to Telegram. Notes require local review. Files and terminal commands stay unavailable. Use `/new`, `/status`, `/cancel` and `/stop` for control.

Telegram runs appear under Personal and share the local queue. Keep NotX running. Disconnecting cancels outstanding Telegram work. For persistent configuration, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_OWNER_ID` in the private profile environment and restart. Remove both and restart to disable it.

## Discord and WhatsApp Business

In **Integrations**, use the dedicated connection form. The server checks access with the selected service without posting a message. Browser-entered tokens stay in the running server's memory. **Disconnect** removes the session. Stop or finish active and scheduled work first. Server-managed settings take priority.

**Discord** — In the [Developer Portal](https://discord.com/developers/applications), create an app, obtain a bot token and install the bot in your server. Grant View Channel and Send Messages in the intended text channel. Enable Developer Mode in Discord and copy the channel ID. Enter both values in **Connect Discord**. Use **Draft message** to review a post. Mentions are disabled. Verification checks bot identity and channel visibility. Actual send permission is confirmed only on a successful post.

To chat privately, optionally enable **Also reply to my private Discord messages** before connecting. Enter your personal Discord user ID. Wait for **Listening for your DMs** and send `!notx /calc 8 * 7` directly to the bot. It will reply automatically in the verified one-to-one chat. The bot ignores server messages, other users and messages without the prefix. Private chat supports `/calc`, `/brief`, `/stats` and plain questions to the selected model in answers-only mode. No project notes, files, terminal or other connectors are available there. Use a dedicated single-shard bot. Keep one request active at a time, with up to six per minute. Changing the model or stopping work ends private chat. Reconnect to opt in again.

**WhatsApp Business** — Add the WhatsApp use case in [Meta for Developers](https://developers.facebook.com/apps/). Follow the [Cloud API setup guide](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started). Enter the sender phone number **ID**, an access token with business management and messaging permissions, and the opted-in recipient's international number as digits. Use **Draft message** only during the 24-hour window after that customer last messaged your business. You must check the window and consent. This local app has no public webhook, personal WhatsApp login or template sender. It supports outgoing free-form text only. Meta may charge fees. An acceptance receipt does not establish delivery.

## Data and maintenance

Data is plain text at `~/.notx-web/workspace.json` by default. Protect this directory, .env and any exports. Close the app before copying or restoring the workspace file. Keep one running instance per folder. Separate OS accounts are needed on shared computers. Only use on a trusted machine and browser. Projects separate history, not OS permissions. Deleting local data cannot retract messages, provider records, backups or exported files. Limits per workspace are 30 projects, 60 notes, 150 runs and 20 active or scheduled runs. Export before deleting old conversations. Never enter secrets as objectives.

From a source checkout run `npm run doctor` for asset and configuration checks and `npm test` for local tests. Optional regression tests for the historical Python bridge use `python -m unittest discover -s tests`. See [legacy notes](docs/LEGACY_WEB.md) for that older workflow. The root index.html and server.py belong to it. Opening that HTML directly does not start the Node agent.

The original NotX mascot in assets/notx.webp is owner supplied. SHA-256 6820269174d65e4d7178da3f4887f49199fb5db6930ed5b33be4f53a27776181.

### Local model setup in the browser

When .env does not specify a model, go to **Providers** and enter the port and model name of a running local server. **Test and save** requests a short response from the keyless loopback endpoint before saving the selection. A configured .env model takes precedence. Only recent turns from the same provider URL and model are eligible for automatic context. Plans in the timeline describe intended actions. Check the event list for actual outcomes.

### Reproduce the offline model check

For another configuration, start a local llama.cpp server with an already downloaded Qwen2.5-0.5B-Instruct Q4_K_M GGUF file. Replace the example filename with your actual path. A small model can still give inaccurate answers or choose the wrong tool.

```sh
llama-server -m qwen.gguf -a notx-local-test -c 4096 -np 1 --host 127.0.0.1 --port 18766 --temp 0 --no-webui
```

Use port `18766` and model `notx-local-test` in Providers. Try “Use the calc tool to compute 173 * 29. Then state the result.” Inspect Run history for the calculation before relying on the answer. This is an optional CPU example. The app does not download or run third-party model binaries on its own.

## Distribution

To build Windows setup from a checkout, install NSIS 3.11 and run `npm run build:windows`. The builder supports Windows with `tar.exe` or Linux with `unzip`. Override the compiler path with `MAKENSIS`. The build fetches the [official Node 24.24.0 x64 ZIP](https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip) or reads a local copy from `NOTX_NODE_ZIP`. Its [published checksum](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt) is pinned in the build script. Output goes to `dist/`. On a **clean Windows test account**, verify the result with PowerShell 7 using `./tests/windows-install.ps1 -Setup (Get-Item dist/*.exe).FullName`. The smoke test performs an actual install and uninstall. It refuses an existing installation.

For a smaller install, download the NotX-Web artifact from a successful Local Node workspace run or run `npm pack --offline --ignore-scripts` in a source checkout. Extract the archive and run `node server.mjs` in the folder containing that file. This distribution omits the legacy bridge, developer tests and personal data.

Named file questions such as “What is the codeword in the file notes.txt?” can propose a local read before contacting the configured model. Approve the file first, then review what the model should see. The app accepts single JSON tool requests, including fenced JSON. Review the actual tool and target in every approval prompt. A model may select the wrong operation.

If the configured model endpoint, model name or tool folders change across a restart, NotX interrupts pending scheduled work for manual review. Check Runs before rescheduling.

### Local source search

Enable read-only indexing with `node server.mjs --code path/to/trusted/source`. Submit `/code myFunction` and approve the scan. The lexical search marks likely declarations and imports. It handles common JS/TS, Python, Go, Rust, Java, CSS and HTML files. It uses a bounded Node scan so Git, ripgrep and Ctags are optional. It does not resolve symbols like a language server. Only use a trusted tree with no concurrent writers. Hidden and common generated directories are skipped. Results may include secrets and persist in local run history. The index cache stays in memory.

Enable source changes separately with `--patch path/to/trusted/source`. Use a clean, backed-up working tree. For example, enter `/patch [{"file":"math.js","find":"return x+1","replace":"return x+2"}]`. You or a model can propose one exact replacement per existing top-level source file, up to six files. Approve reading, inspect the diff and approve writing separately. Each replacement saves a private backup. If a later write fails, NotX attempts to restore earlier file contents in reverse order only while their digests still match the patch. Inspect the failed file and any manual recovery notices. A crash can leave partial changes. Permissions may remain more restrictive after recovery. Test changes separately with an explicitly approved command. Generated code can be unsafe to run.

### Local inference

In Providers, select OpenAI compatible for llama.cpp or Ollama native for a local Ollama server. Enter the exact model name and port. Choose Answers only for smaller models that do not reliably follow tool instructions. The legacy local-model setup probes loopback before saving; saved-provider configurations can instead be saved without a network request. A successful probe only establishes that the endpoint answered. The optional live smoke test is `node tests/local-model.mjs openai 18766 smol` for an already-running server on that port with model alias smol. It uses temporary storage, answers only and a 256-token output cap.

### Trusted MCP

Set `NOTX_MCP_URL=http://127.0.0.1:9900/mcp` and `NOTX_MCP_TOOLS=echo,lookup` only for a trusted local server. Restart, review `/mcp list`, then review each call such as `/mcp echo {"text":"hello"}`. The client supports MCP 2025-06-18 Streamable HTTP JSON responses, discovery across up to eight pages and text results. It does not handle stdio, SSE-only servers or authentication. Tools may act outside the computer. Returned text is untrusted and stays in local history.

### Skills, delegation and streaming

In Settings choose Install JSON template to inspect a sample skill. Only schema 1 with one `{{input}}` and the built-in calc, brief or stats tool is accepted. Invoke the sample with `/skill double 7`.

For a configured model, use `/delegate` followed by two or three independent questions on separate lines. Each question goes to the provider without shared history or tool permissions. Calls run sequentially and share the run request and time limits. Answers require review.

Set `NOTX_STREAM=1` for compatible SSE or Ollama NDJSON servers. OpenAI-compatible streaming requires support for stream_options.include_usage. Tools and keyed providers display progress counts. Unkeyed answers-only models may show partial text. In Runs, token totals cover reported usage only. Price estimates use both per-million rates in .env and exclude cache discounts and other fees.

### Approved outbound integrations

For persistent connections, configure optional credentials in the profile's private .env and restart. The [Discord and WhatsApp forms](#discord-and-whatsapp-business) also work without editing files. Use the minimum permissions and keep .env out of version control. Each action requires local review. Requests are never automatically retried after ambiguous responses.

- GitHub uses NOTX_GITHUB_REPO (owner/repository) and NOTX_GITHUB_TOKEN. Review `/github issue 12` or `/github pr 4`. Only enable NOTX_GITHUB_COMMENTS=1 if posting is intended. Use `/github comment 12` and the comment on the next line.
- Discord uses NOTX_DISCORD_CHANNEL and NOTX_DISCORD_TOKEN for a bot with send permission. Review `/discord message`. Mentions are disabled.
- WhatsApp Business uses NOTX_WHATSAPP_PHONE_ID, NOTX_WHATSAPP_TO (international digits) and NOTX_WHATSAPP_TOKEN. Review `/whatsapp message`. Only send permitted text to an opted-in recipient within the applicable messaging window. The Cloud API response confirms acceptance only.

### Backup and restore

Finish all runs and schedules and stop the server. Supply NOTX_BACKUP_PASSPHRASE privately through your environment (16 characters minimum). Do not put the passphrase on the command line. Run `node backup.mjs create /path/to/workspace /private/backup.bin` and restore with `node backup.mjs restore /new/workspace /private/backup.bin`. The workspace is the private data directory containing workspace.json. The destination directory must not exist. Remove the passphrase from your environment before launching NotX. Backups include sensitive conversation history. Protect the archive and passphrase separately. The CLI requires filesystem hard links. Restored runs start stopped, with connection settings excluded. Review data and select Resume before starting new work. A JSON export is unencrypted and cannot be used with this restore command.

### Privacy and retention

Use the **Local only** Start menu shortcut, run `node server.mjs --local-only` or set `NOTX_LOCAL_ONLY=1` before startup. Omit `--terminal`. It disables remote models, messaging, browser automation, MCP and terminal access. Only numeric loopback model endpoints can be used. The model server itself can still contact the network. For full isolation, run trusted offline software with external networking disabled.

Use Knowledge for note edits and deletions. The conversation view can delete individual text attachments or the entire thread. Project deletion also removes its tasks, notes and conversations. Saved answers may contain material copied from attachments or notes. Deletion does not erase provider records, messages, exports, backups, files on disk or filesystem recovery data. Review these separately.

### Platform verification

From the checkout run `node tests/platform.mjs` to check the native launcher, a relative path containing spaces, private login, origin checks, health and shutdown. An optional argument selects a separate extracted package. On Termux keep the workspace inside the app's private directory. For WSL2, run the Linux commands inside the distribution and verify localhost forwarding in the Windows browser. On iOS and iPadOS use the browser through an authenticated private tunnel. There is no bundled iOS runtime. On a VPS forward the same port over SSH, leave the server on loopback and protect the launch URL like a password. Never bind the service to a public interface.

## Troubleshooting

- If the private URL stops working, reopen the link from the current process. After ten failed logins, wait a minute. Use a separate browser profile on shared machines.
- If the port is busy, try `node server.mjs --port 0`. When using a tunnel forward the selected port and use the same host and port in the browser.
- If the workspace is locked, close the original process. If a checksum fails, preserve the original file, stop all writers and restore a trusted encrypted backup to a new folder.
- If a model times out or produces malformed actions, check its protocol and context window, reduce history, or choose Answers only. Review all proposed changes manually. Never use a model statement as sole proof of success.
- If a command cannot find a tool, check that it is on the inherited PATH. Terminal children receive a limited environment. Projects share the selected working directory and OS permissions.
- A successful doctor check verifies assets and configuration, not live connectivity. See docs/RELEASE_REVIEW.md for verification limits.

### Acceptance checks from the source checkout

Run `sh tests/device.sh` in private storage on Termux or a WSL2 Linux filesystem. It installs offline, runs the launcher and installed package, and checks temporary workspaces, permissions, backup, cancellation and restart. Complete the browser steps in [the review register](docs/RELEASE_REVIEW.md) on the actual target. Desktop Linux alone cannot certify these environments.

With a trusted local server already listening, run `node tests/model-acceptance.mjs 18766 notx-eval openai stream` for an OpenAI-compatible server or `node tests/model-acceptance.mjs 11434 your-model ollama stream` for native Ollama. Replace the port and model with the actual local settings. Repeat with `regular` instead of `stream` to evaluate non-streaming responses. This opt-in evaluation uses isolated workspace data and literal loopback, with no terminal or file access. It checks the actual protocol response format, exact English and Hindi responses, structured calculation, recovery and cancellation. A failed check exits nonzero. A successful fixture or HTTP response alone does not establish live model acceptance.

## Saved providers

In **Providers**, choose the service and enter the exact model ID. The configuration name is optional. The saved card links to the provider’s key page for supported hosted services. For Custom use an HTTPS API base including any required version path. For llama.cpp use a loopback base ending in /v1. Ollama takes the local server root. Choose regular or streaming and whether the model may propose tools. Start with answers only. Save settings, enter the key in the masked session field if needed, and click **Use model**. Saving and switching are offline. **Test connection** sends a small prompt and may incur charges. **Discover models** requests the active server's model list. Use the editable model field if discovery is unavailable. Discovery shows up to 500 IDs from the first response. Select **Use model** again after editing.

Up to 16 configurations per profile. Use different keys per connection. Keys expire at server shutdown. Replacing or removing one deselects that account and starts a fresh history scope. Delete and recreate a connection to change its trusted base or capability. Cancel or finish outstanding work before switching. Saved selections last for this server session. Restart returns to .env or the legacy local selection. To migrate, create and verify the new entry, then remove the old model variables from .env and restart. Enter the key again. Do not put it into a URL or chat. Use an OS secret manager outside the app for safekeeping. Removing an entry does not erase existing conversations or revoke a key at the vendor.

### Protocol scope and official references

- [OpenAI Chat Completions](https://platform.openai.com/docs/api-reference/chat/create), [Gemini compatibility](https://ai.google.dev/gemini-api/docs/openai), [OpenRouter](https://openrouter.ai/docs/quickstart), [Groq](https://console.groq.com/docs/openai), [DeepSeek](https://api-docs.deepseek.com/), custom compatible APIs and [llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) use chat completions. Streaming expects SSE and usage support where available.
- [Claude Messages](https://platform.claude.com/docs/en/api/messages/create) uses native system messages, API key headers, text blocks and SSE. [Ollama](https://docs.ollama.com/api/chat) uses native chat, tags and NDJSON.
- Tool proposals use NotX's validated JSON text protocol. Native vendor function calls, multimodal content, reasoning blocks and OAuth are outside this profile. Model-specific endpoints, capabilities, stream options and prices vary. Remote presets are fixture-tested, not live-certified. No automatic fallback.

## Develop and verify

From a trusted source checkout, use:

```sh
npm ci --offline --ignore-scripts --no-audit
npm run doctor
npm test
node tests/platform.mjs
npm run test:native
```

The optional legacy bridge has its own Python tests. Browser and distribution checks run in [GitHub Actions](https://github.com/TheNotXDev/NotX-Agent-Web/actions). See [contribution guidance](CONTRIBUTING.md) for test scope and reporting expectations. No package has been published to npm.

## Project status and licensing

Development continues in the public repository. The main branch exposes the current development preview, not a stable release. Check the [acceptance register](PROGRESS.md) before relying on a capability. The project-wide open-source license has not yet been selected by the rights holder. Public source visibility is not a grant of permission to redistribute or relicense code or assets. Separately licensed third-party components retain their existing license terms. See [security guidance](SECURITY.md) for responsible issue handling.
