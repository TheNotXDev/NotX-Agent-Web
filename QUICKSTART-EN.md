# Run NotX Web on your device

## Install on 64-bit Windows

1. In GitHub's [Local Node workspace](https://github.com/TheNotXDev/NotX-Agent-Web/actions/workflows/node-web.yml?query=branch%3Amain), download **NotX-Windows-x64** from a successful build and extract the ZIP. GitHub may ask you to sign in.
2. This preview is not digitally signed. In PowerShell, run `Get-FileHash .\NotX-Agent-Web-*-win-x64.exe -Algorithm SHA256` and compare the result with the `.sha256` file from the trusted build. Do not run the installer if the hashes do not match.
3. Open the installer. Node.js is included, so you do not need to install it separately or grant administrator access. After the checks pass, the installer displays **Installation is 100% complete**.
4. Select **Run NotX**, then click **Finish**. Chrome or your default browser opens. If it does not, open the full private link printed in the console in Chrome on the same computer. Keep the console open and do not share the link.
5. The next time you start NotX, open **NotX Agent Web** from the Start menu. To disable external models, messaging, and terminal access, stop the server first and open **NotX Agent Web (Local only)**. A separately running model server may still use the internet.

To remove an older version, stop the server and open Windows **Settings → Apps → Installed apps**. Your profile stays in `%USERPROFILE%\.notx-web`. If you saved a private `.env` file or other personal files in the installation folder, move them to a safe place before reinstalling.

The **source ZIP** and other platforms require Node.js 22.13 or later. Running the app does not require any additional npm packages, Python, or a cloud account.

## Android and Termux

For the first installation, run these commands in the Termux home directory. You need an internet connection to download the software.

```sh
cd ~
pkg install nodejs-lts git
node -v
git clone https://github.com/TheNotXDev/NotX-Agent-Web.git
cd NotX-Agent-Web
node server.mjs
```

On subsequent runs, use these two commands:

```sh
cd ~/NotX-Agent-Web
node server.mjs
```

## Run from source on Windows, Linux, and macOS

Extract the GitHub ZIP. On Windows, open `start.bat`. On Linux or macOS, open a terminal in the extracted folder and run `sh start.sh`. You can also run `node server.mjs` on any of these platforms.

## First run

1. Open the full private link from the terminal in a browser on the same device. It contains the login key. Do not share it.
2. Submit `/calc 173 * 29`. The result should be **5017**. No AI model is needed.
3. Submit `/save My first note` and select **Approve once**. Then submit `/find first` to find it.
4. Select **Meet NotX** to watch the 40-second film. Trying the samples in **Take a quick tour** does not change your real files.
5. In **Providers**, enter your service and the exact model ID, then select **Save configuration**. If the provider requires a key, enter it on the same card using **Set or replace key**, then select **Use model**. Choose **Test connection** to verify the setup. NotX does not include a model. An external provider receives your questions and the context needed for the request, and may charge for usage.

## Connect your bots

Open **Integrations**. Connections work only in standard mode. Tokens entered through the browser are removed when you stop the server or disconnect. Enter tokens only in the local form.

- **Telegram:** Send `/newbot` to [BotFather](https://t.me/BotFather) to create a dedicated bot. Enter its token. If you do not know your numeric Telegram user ID, open **Find my Telegram ID**. Send the displayed command in a private chat with your bot, then click **Find ID** within three minutes. Check the returned ID and select **Verify and connect**. Send `/help` to the bot to get started.
- **Discord:** Create a bot in the [Developer Portal](https://discord.com/developers/applications), add it to your server, and give it **View Channel** and **Send Messages** permissions in the selected channel. Enable Developer Mode to copy the channel ID. In **Connect Discord**, enter the ID and the bot token. For direct messages, select the separate option and enter your user ID. Once connected, DM the bot `!notx /calc 8 * 7`. Private replies go to the same account. Each channel post requires separate approval.
- **WhatsApp Business:** You need the phone number ID and token from the [Meta Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started), plus the customer's number including the country code. The customer must have opted in and sent you a message within the past 24 hours. Only outgoing text replies are supported. Check WhatsApp to confirm delivery.

Use **Draft message** to prepare a message. Check the channel or number and the full message before selecting **Approve once**.

## Data and permissions

- By default, data stays unencrypted on this device in `~/.notx-web`. To use a separate profile, run `node server.mjs --profile study`.
- To enable file access, run `node server.mjs --files .`. Try `/list` and `/read notes.txt`. Existing files are not overwritten.
- Terminal access is off by default. If you need it, run `node server.mjs --terminal .`, then try `/shell node --version`. Commands run with your account's permissions and can make changes outside the selected directory. Approve only commands you understand.
- Remove private information before sending file or command output to a model. Use **Finish locally** to keep the result on the device.
- Press **Ctrl+C** to stop the server. Android may stop Termux in the background. Scheduled work runs only while the server is running.
