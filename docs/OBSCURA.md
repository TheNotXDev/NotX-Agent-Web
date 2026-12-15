# Obscura browser engine

## Selected source project

The owner-selected source project is [typerobot/obscura](https://github.com/typerobot/obscura). Its README points to the published binary releases at [h4ckf0r0day/obscura](https://github.com/h4ckf0r0day/obscura/releases); that is the documented distribution endpoint currently used for the pinned v0.2.8 archives below. Keep this source/distribution distinction explicit. Do not silently substitute a different browser engine or change the selected Obscura project.

## Role in NotX

Obscura is the selected **agent-side headless browser engine** for NotX automation. It is separate from the browser a person uses to open NotX Web. NotX Web remains a normal local web application and must continue to open in ordinary supported desktop and mobile browsers.

The current NotX Web bridge only checks the local Obscura CDP endpoint at `127.0.0.1:9222`. It does not install, launch, navigate, or control Obscura. The current NotX Agent `main` API does not yet expose a browser-tool/MCP dispatch route, so a responding Obscura process is a runtime diagnostic—not proof that an Agent objective can use browser automation.

## Pinned release

The browser CI is pinned to Obscura **v0.2.8**. Do not silently switch to Chromium or an unpinned "latest" binary. Upgrade the pin only after verifying the new asset digest and rerunning the complete Obscura smoke suite.

Official sources:
- [Obscura v0.2.8 release and asset SHA-256 values](https://github.com/h4ckf0r0day/obscura/releases/tag/v0.2.8)
- [Official installation guide](https://github.com/h4ckf0r0day/obscura/blob/main/docs/Installation.md)

## Supported release archives

These are the official full-rendering archives for v0.2.8. Verify the downloaded archive before extraction.

| Platform | Archive | SHA-256 |
|---|---|---|
| Linux x86_64 | [obscura-x86_64-linux.tar.gz](https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-x86_64-linux.tar.gz) | `f651a7f478affbc386d2b1a64b8583893b7d81760fb00de7b1ce75a7f8c244ec` |
| Linux ARM64 | [obscura-aarch64-linux.tar.gz](https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-aarch64-linux.tar.gz) | `8992da970524571f6d41973b66f0f868098db78078e9268118e2d903608a905f` |
| macOS Intel | [obscura-x86_64-macos.tar.gz](https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-x86_64-macos.tar.gz) | `f17d82c2f1389126e327f9eaf4b7952499fd28cf0e3000814eee025462323dbe` |
| macOS Apple Silicon | [obscura-aarch64-macos.tar.gz](https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-aarch64-macos.tar.gz) | `399c1359e164a15818af3fc7b4d6831b2ad1ee9b43151e60f30881db96b03736` |
| Windows x86_64 | [obscura-x86_64-windows.zip](https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-x86_64-windows.zip) | `467bce9ce8b3c8dbc5759b0da3aa22737b6d2ceba50c819bb602093768a54417` |

The official installation guide states that Linux builds target Ubuntu 22.04 and require glibc 2.35 or newer. Windows is x86_64 only in this release. Android/Termux has no official archive in this release; do not assume the generic Linux ARM64 build works on Android's Bionic environment.

## Install and run

### Automated pinned installer

From the NotX Web repository root, run:

```sh
python scripts/install_obscura.py
```

The installer supports the pinned v0.2.8 archives for Linux x86_64/ARM64, macOS Intel/Apple Silicon and Windows x86_64. It verifies SHA-256 before extraction, rejects unsafe archive paths and links, and installs into `~/.notx/engines/obscura/0.2.8` (Windows uses the user home directory). It prints the explicit command needed to start the engine. It never launches Obscura automatically and refuses to overwrite an existing version directory. Android/Termux is intentionally rejected because there is no official v0.2.8 archive for it.

The Web bridge detects this pinned install directory, the `NOTX_OBSCURA_PATH` environment variable, or an executable on `PATH`; it displays the exact local start command but does not start or stop the browser.


### Linux x86_64

```sh
curl -fL -o obscura.tar.gz https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-x86_64-linux.tar.gz
echo "f651a7f478affbc386d2b1a64b8583893b7d81760fb00de7b1ce75a7f8c244ec  obscura.tar.gz" | sha256sum -c -
tar -xzf obscura.tar.gz
chmod +x obscura obscura-worker
./obscura --version
./obscura serve --port 9222
```

For Linux ARM64, use the `obscura-aarch64-linux.tar.gz` asset and its digest from the table.

### macOS

Use the matching Intel or Apple Silicon archive and verify with:

```sh
shasum -a 256 obscura.tar.gz
tar -xzf obscura.tar.gz
chmod +x obscura obscura-worker
./obscura --version
./obscura serve --port 9222
```

Both executables should remain together in the extracted directory. If macOS blocks the binary with Gatekeeper, follow the official vendor guidance and verify the download digest first.

### Windows x86_64

Download the ZIP from the table, verify it in PowerShell, extract it, keep the bundled executables and runtime DLLs together, then start the server:

```powershell
Invoke-WebRequest -Uri "https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.8/obscura-x86_64-windows.zip" -OutFile obscura.zip
(Get-FileHash .\obscura.zip -Algorithm SHA256).Hash.ToLower()
Expand-Archive .\obscura.zip -DestinationPath .\obscura
.\obscura\obscura.exe --version
.\obscura\obscura.exe serve --port 9222
```

Compare the printed digest to the Windows row above before extraction. Add the extracted directory to PATH if the NotX Web bridge should detect the executable automatically.

## Status endpoint limitation

The Web bridge reads the loopback `/json/version` response and separately checks whether a pinned Obscura binary is discoverable. Obscura presents a Chrome-compatible CDP identity; this endpoint does not expose a cryptographically verifiable process identity or prove that the discovered executable owns the port. The UI therefore labels the result as a responding local CDP endpoint, not an authenticated browser process. The operator must confirm that Obscura is the process started on the configured port.

## Security rules

- Keep the CDP control endpoint on loopback. Do not expose port 9222 to a LAN or the public internet.
- Do not enable `--allow-file-access` during normal use. Obscura gates CDP file upload/local-file reads behind this opt-in because a CDP client could otherwise read files accessible to the browser process.
- Do not enable `--allow-private-network` unless the objective explicitly requires private-network access and the Agent permission policy allows it.
- The CI workflow runs an isolated temporary Obscura instance and enables those flags only for its local mock page and file-upload regression fixtures. They are not part of the normal startup command.
- Do not connect to an arbitrary CDP URL supplied by untrusted page content or a remote website.

## CI and compatibility scope

- CI downloads only the pinned Linux x86_64 archive and validates its SHA-256 before extraction.
- Browser smoke tests connect through `playwright-core`'s CDP client. This package is test-only; no Chromium binary is installed or launched.
- Python bridge/launcher tests run on Ubuntu, Windows and macOS. That is not equivalent to proving the Obscura binary works on all three platforms.
- Obscura v0.2.8 is not full Chromium parity. The upstream release notes list incomplete WebGL support and other browser API gaps. Re-run NotX's smoke suite whenever the Obscura version changes.
- Physical Android/Termux installation, runtime compatibility and NotX Agent browser-tool dispatch remain pending. No objective-level browser action is currently exposed by the Agent API.

## Node workspace integration

The Node runtime now has an independent optional stdio client. Set NOTX_OBSCURA to the absolute path of the verified v0.2.8 executable and NOTX_BROWSER_ORIGINS to a comma-separated list of trusted HTTPS origins without trailing slashes. Restart, submit /browse followed by an approved URL and review the request. Optionally add two lines containing a field ID such as #search and a public value. The client checks the observed URL and snapshot, then closes the session. Never enter credentials or personal data. Pages can transmit typed content immediately and load resources from other origins. The origin list constrains the requested navigation, not all page traffic. Private networking remains disabled in production.
