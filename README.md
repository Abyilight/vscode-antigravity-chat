**[⬇ Download v0.7.0 for Windows (.vsix)](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix)** · [GitHub Release](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0) · [繁體中文](README.zh-TW.md)

# Antigravity for VS Code Chat

Use your signed-in Google Antigravity CLI in VS Code with this unofficial Windows extension. v0.7.0 adds a standalone **Agents** environment alongside editor Chat.

| Task | Where to start | History |
| --- | --- | --- |
| Work on a local project | Open **Chat** in a trusted folder and select **Antigravity** below the input box | Editor **Sessions** |
| Chat without a workspace | **Open in Agents → New Session → This Computer → Antigravity (Local) → Chat** | Standalone **Chats** |

**Only see Copilot, Claude and Codex in Agents?** Click **This Computer** on the left above the input box. Select **Antigravity (Local)** when it shows **Connected**. Choose **Chat** in the middle and VS Code selects **Antigravity** on the right. [Environment screenshot](docs/images/agents-environment.jpeg) · [Model picker](docs/images/agents-models.jpeg)

[Manual setup](#install) · [Open in Agents walkthrough](#agents) · [Changes](CHANGELOG.md) · [Verify the download](#verify)

## Install with an AI agent

Copy this prompt into an agent with terminal and file access on your Windows PC. Complete Google sign-in yourself.

[Copy English prompt](INSTALL-AGENT.txt) · [中文安裝提示詞](INSTALL-AGENT.zh-TW.txt)

<details>
<summary>Expand and use the copy button in the top right of the code block</summary>

```text
Install and verify Antigravity for VS Code Chat 0.7.0, an unofficial extension, on my local Windows PC. Perform the steps you can. If you have no local access, tell me. Do not install in a cloud environment, WSL or a remote host.

VSIX https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix
SHA-256 cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
Extension ID local-bridge.antigravity-harness

1. Locate VS Code Stable, code.cmd and the active profile, including custom installations. Check for VS Code 1.x at least 1.151.0. Check the extension ID with --list-extensions --show-versions. Skip an installed copy of this version and never downgrade a newer one.
2. Check %USERPROFILE%\.gemini\bin\agy.exe. If missing, use Google's official Windows CLI guide to install it and verify the path. Run agy --version and agy login --status. Let me handle any Google sign-in. Never request or display credentials. Continue independent steps while sign-in is pending.
3. If installing or upgrading, download the .vsix from the GitHub Release above to a temporary folder. Verify it with Get-FileHash -Algorithm SHA256. Stop on mismatch. Run code.cmd --install-extension "<absolute VSIX path>" and check the exit code. For a named profile, use --profile "<profile name>" for all checks and installation.
4. Locate the matching argv.json (usually %USERPROFILE%\.vscode\argv.json). Back it up before editing. Preserve JSONC comments and other settings. Add just the extension ID above to the enable-proposed-api array once, creating it if missing. Do not use wildcards, patch VS Code or enable Turbo.
5. Verify the installed version and re-read argv.json. Protect unsaved work and ask before fully quitting and reopening VS Code. If restarting would interrupt the current task, give manual restart instructions.
6. Perform both UI checks only if authorized to interact with the desktop. Do not send test messages or project data, or change connection settings.
   a. Editor sidebar. In a trusted local folder, start a new Chat and select Antigravity. Check for available models, the + at the top of the model picker and Request Review. Paid plan rows are previews and vary by account.
   b. Standalone window. Use Open in Agents → New Session → This Computer on the left → Antigravity (Local). Wait for Connected, select Chat in the middle and confirm that Antigravity is selected on the right and its model picker opens. This environment supports chats without a workspace.
7. Report the installed version, configuration, sign-in status, restart and both UI checks separately. Include the backup path and identify anything you could not verify.

Google CLI guide https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli
```

</details>

<a id="install"></a>

## Install on Windows

Use VS Code desktop 1.151.0 or later in the 1.x series. Tested with VS Code 1.151.1 and Antigravity CLI 1.6.7. The extension uses proposed APIs that can change between releases.

### 1. Check the CLI and sign in

Follow [Google’s Windows CLI instructions](https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli). Open a new PowerShell window and check the executable this extension uses.

```powershell
$agy = Join-Path $HOME ".gemini\bin\agy.exe"
Test-Path $agy
& $agy --version
& $agy login --status
```

The path check should print `True`. If it prints `False`, check the CLI installation path. If you are signed out, run `& $agy login`, finish Google sign-in and repeat `& $agy login --status`.

### 2. Install the VSIX

1. [Download antigravity-harness-0.7.0.vsix](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix). You can also select the `.vsix` under **Assets** on the [v0.7.0 Release page](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0). Keep the file as downloaded.
2. In VS Code press **Ctrl+Shift+P**, run **Extensions: Install from VSIX...** and select the downloaded file.
3. Press **Ctrl+Shift+X** and search for `@id:local-bridge.antigravity-harness`. Check that **0.7.0** is installed and enabled.

### 3. Enable the proposed APIs

Press **Ctrl+Shift+P** and run **Preferences: Configure Runtime Arguments**. This opens `argv.json`.

- For an empty configuration, use the example below.
- If other settings exist, add only the property inside the existing braces. Separate properties with commas.
- If `enable-proposed-api` already exists, append `"local-bridge.antigravity-harness"` to its array once. Keep every other extension ID.

```json
{
  "enable-proposed-api": ["local-bridge.antigravity-harness"]
}
```

Save your work and wait for active tasks to finish before fully restarting VS Code. When upgrading, keep the existing extension ID and reopen your conversations. Reload the Agents window if its menus still show the previous version.

### 4. Verify your first chat

Open a trusted local folder. In **Chat**, start a new conversation with **+**. Click the harness name below the message box and choose **Antigravity**. Select an available model and keep **Interactive** and **Request Review** selected.

![Editor Chat with Antigravity in the agent list](docs/images/harness.png)

*The editor menus shown here may vary with your VS Code version. The standalone Agents screenshots show v0.7.0.*

Send `Reply with OK only. Do not use tools or read files.` A reply confirms the connection. This test uses your Google account quota.

<a id="agents"></a>

## Open in Agents

1. Click **Open in Agents → New Session**. In the **This Computer** menu on the left, select **Antigravity (Local)** when it shows Connected.

   ![Select the connected local environment](docs/images/agents-environment.jpeg)

2. Select **Chat** in the middle. The grey **Antigravity** label means the only agent in this environment is already selected. Pick a Gemini model at the bottom right.

   ![Model picker in Agents](docs/images/agents-models.jpeg)

3. [Resume conversations](docs/images/agents-history.jpeg) under **Chats**. Choose **This Computer** again for other providers. If the environment is missing, wait for active work to finish before reloading Agents. Check that the extension and `chat.remoteAgentHostsEnabled` are enabled there.

Standalone chats use an empty directory and default CLI permissions. For project access, use the editor Chat view. The two surfaces keep separate histories. The local service listens on 127.0.0.1 with a new connection token on each start. Google CLI processes prompts and attachments. Closing Agents can interrupt active responses.

[Offline walkthrough in Traditional Chinese](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/v0.7.0/docs/Open-in-Agents.html) · Save the HTML file to view the environment, model and history screenshots offline.

## Using the controls

### Models and usage

![Editor model picker with the Add Models button, Gemini models and paid plan previews](docs/images/pro-ultra.jpeg)

Click the model name to switch models. Click the adjacent thinking level to adjust it or pin a model. The dashboard icon next to **Request Review** opens **Models & Usage**. Choose **View Usage** for quota and context or **Refresh Models** after changing plans. Available models and context capacity depend on the CLI and account.

**Paid plan** previews show Gemini Carbon, Gemini Neon, Claude Opus 5.5 and Claude Sonnet 5.5 when unavailable. The bridge blocks preview requests locally. After a plan change, run **Antigravity Chat: Refresh Models** to check CLI access. [Plan details](docs/images/plan-details.jpeg)

Use **+** at the top of the picker to open [Language Models → Add Models](docs/images/providers.jpeg). If the button is missing, run **Antigravity Chat: Add Models...** from the Command Palette. Adding a provider does not change your Google subscription.

[Find the + button](docs/images/add-models.jpeg) · [Paid model list](docs/images/paid-models.jpeg)

### Editor Chat modes

![Interactive, Ask, Plan and Autopilot in the mode menu](docs/images/modes.png)

**Interactive** works step by step. **Plan** starts with a plan. **Ask** requests an answer only. **Autopilot** requests completion and verification. Ask and Autopilot use prompt instructions. Ask declines approval requests but cannot guarantee read-only execution.

### Permissions and data

![Local permissions with Request Review selected and Auto unavailable](docs/images/permissions.png)

**Request Review** follows existing CLI rules. **Accept Edits** automatically allows workspace edits. **Auto** requires sandbox support. **Turbo** allows unrestricted commands and file changes for one confirmed turn, including outside the workspace.

Google processes prompts and attached data through your signed-in CLI. Check the selected provider before attaching conversation history. Only trusted local workspaces are supported. In a multi-root workspace the first folder is used.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Antigravity is missing | Check the ID in `argv.json`, fully exit VS Code and start a new Chat in a trusted local folder. |
| Models are missing | Check CLI login and run **Antigravity Chat: Refresh Models** from the Command Palette. |
| A request fails | Open **View → Output** and select **Antigravity · Chat bridge** to check the model and connection. |

To uninstall, remove the extension, remove only its ID from the runtime arguments and restart VS Code. [More on attachments, permissions and rollback (Traditional Chinese)](bridge/README.md)

<a id="verify"></a>

<details>
<summary>Verify the download, run tests or build from source</summary>

Before installing, run `Get-FileHash .\antigravity-harness-0.7.0.vsix -Algorithm SHA256` in PowerShell from the download folder.

Use Node.js 20+ and Python 3.10+ from the repository root. The tests use local fixtures and do not need an account.

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs test5.cjs test6.cjs
python pack.py
```

To build the published source, use the [v0.7.0 tag](https://github.com/Abyilight/vscode-antigravity-chat/tree/v0.7.0) in a separate checkout. The packaging script overwrites the matching VSIX in the repository root. ZIP timestamps can change the resulting hash.

Expected SHA-256 for the published 0.7.0 VSIX

```
cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
```

</details>
