**[⬇ Download v0.7.0 for Windows (.vsix)](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix)** · [Changes](CHANGELOG.md) · [繁體中文安裝指南](README.zh-TW.md)

# Antigravity for VS Code Chat

Choose **Chat → Antigravity** for an open local project. For a standalone conversation, select **Open in Agents → New Session → This Computer → Antigravity (Local)**. This unofficial Windows extension uses your local Google Antigravity CLI.

[What changed](CHANGELOG.md) · [Environment picker](docs/images/agents-environment.jpeg) · [Agent and models](docs/images/agents-models.jpeg)

## Install with an AI agent

Copy this prompt into an agent with terminal and file access on your Windows PC. Complete Google sign-in yourself.

[Copy English prompt](INSTALL-AGENT.txt) · [中文安裝提示詞](INSTALL-AGENT.zh-TW.txt)

<details>
<summary>Expand and use the copy button in the top right of the code block</summary>

```text
Install and verify Antigravity for VS Code Chat 0.7.0, an unofficial extension, on my local Windows PC. Perform the steps you can. If you have no local access, tell me. Do not install in a cloud environment, WSL or a remote host.

VSIX https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix
SHA-256 cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
Extension ID local-bridge.antigravity-harness

1. Locate my VS Code Stable desktop installation, code.cmd and active profile, including custom paths. Check for VS Code 1.x at least 1.151.0. Skip reinstalling this version and never downgrade a newer version.
2. Check %USERPROFILE%\.gemini\bin\agy.exe. If missing, use Google's official Windows CLI guide to install it and verify the path. Run agy --version and agy login --status. Let me handle any Google sign-in. Never request or display credentials. Continue independent steps while sign-in is pending.
3. If installation is needed, download the VSIX above to a temporary folder. Verify it with Get-FileHash -Algorithm SHA256. Stop on mismatch. Run the detected code.cmd with --install-extension "<absolute VSIX path>" and check the exit code.
4. Locate the matching argv.json (usually %USERPROFILE%\.vscode\argv.json). Back it up before editing. Preserve JSONC comments and other settings. Add just the extension ID above to the enable-proposed-api array once, creating it if missing. Do not use wildcards, patch VS Code or enable Turbo.
5. Confirm the ID and version with --list-extensions --show-versions and re-read argv.json. Protect unsaved work and ask before fully quitting and reopening VS Code if required. If restarting would interrupt your own session, give me manual restart instructions.
6. If you have UI access, start a new Chat in a trusted local folder and verify Antigravity, available models and Request Review. Do not send project data. Report installation, configuration, sign-in, restart and UI verification separately. Include the backup path, pending actions and any checks you could not perform.

7. Use Open in Agents → New Session → This Computer → Antigravity (Local). Check for Connected. Select Chat and verify the Antigravity label and Gemini models. This separate environment only handles chats without a workspace. Report both UI checks separately. Do not send test messages or change connection settings without consent.

Google CLI guide https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli
```

</details>

![VS Code Chat harness picker with Antigravity below Local](docs/images/harness.png)

*Some editor screenshots show earlier versions. The Agents screenshots below show 0.7.0.*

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

1. [Download antigravity-harness-0.7.0.vsix](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix). Keep the .vsix file intact.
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

Save the file, close **all** VS Code windows and reopen VS Code so it reads the new startup arguments.

### 4. Verify your first chat

Open a trusted local folder. In **Chat**, start a new conversation with **+**. Click the harness name below the message box and choose **Antigravity** as shown above. Select an available model and keep **Interactive** and **Request Review** selected.

Send `Reply with OK only. Do not use tools or read files.` A reply confirms the connection. This test uses your Google account quota.

## Open in Agents

1. Click **Open in Agents → New Session**. In the **This Computer** menu on the left, select **Antigravity (Local)** when it shows Connected.

   ![Select the connected local environment](docs/images/agents-environment.jpeg)

2. Select **Chat** in the middle. The grey **Antigravity** label means the only agent in this environment is already selected. Pick a Gemini model at the bottom right.

   ![Model picker in Agents](docs/images/agents-models.jpeg)

3. [Resume conversations](docs/images/agents-history.jpeg) under **Chats**. Choose **This Computer** again for other providers. If the environment is missing, wait for active work to finish before reloading Agents. Check that the extension and `chat.remoteAgentHostsEnabled` are enabled there.

Standalone chats use an empty directory and default CLI permissions. For project access, use the editor Chat view. The two surfaces keep separate histories. The local service listens on 127.0.0.1 with a new connection token on each start. Google CLI processes prompts and attachments. Closing Agents can interrupt active responses.

## Using the controls

### Models and usage

![Gemini model list showing thinking level and context capacity](docs/images/pro-ultra.jpeg)

Click the model name to switch models. Click the adjacent thinking level to adjust it or pin a model. The dashboard icon next to **Request Review** opens **Models & Usage**. Choose **View Usage** for quota and context or **Refresh Models** after changing plans. Available models and context capacity depend on the CLI and account.

**Paid plan** previews show Gemini Carbon, Gemini Neon, Claude Opus 5.5 and Claude Sonnet 5.5 when unavailable. The bridge blocks preview requests locally. After an upgrade, run **Antigravity Chat: Refresh Models** to check CLI access. [Plan details](docs/images/plan-details.jpeg)

Use **+** at the top of the picker to open [Language Models → Add Models](docs/images/providers.jpeg). Adding a VS Code provider does not change your Google subscription.

### Modes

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

To uninstall, remove the extension, remove only its ID from the runtime arguments and restart VS Code.

<details>
<summary>Verify the download, run tests or build from source</summary>

Run `Get-FileHash .\antigravity-harness-0.7.0.vsix -Algorithm SHA256` in PowerShell from the download folder.

Use Node.js 20+ and Python 3.10+ from the repository root. The tests use local fixtures and do not need an account.

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs test5.cjs test6.cjs
python pack.py
```

The packaging script writes the VSIX into the repository root. Rebuilding can change ZIP timestamps.

Expected SHA-256 for the published 0.7.0 VSIX

```
cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
```

</details>
