**[⬇ Download v0.4.1 for Windows (.vsix)](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.4.1/antigravity-harness-0.4.1.vsix)** · [Release notes & assets](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.4.1) · [繁體中文安裝指南](README.zh-TW.md)

# Antigravity for VS Code Chat

Choose **Antigravity** in VS Code’s built-in Chat and switch models without leaving your editor. This unofficial Windows extension connects to your local Google Antigravity CLI over ACP.

![VS Code Chat harness picker with Antigravity below Local](docs/images/harness.png)

*These screenshots show an earlier build. In 0.4.1 the provider label is Antigravity, and the mode and permission menus have shorter descriptions.*

## Install on Windows

Use VS Code desktop 1.151.0 or later in the 1.x series. Tested with VS Code 1.151.1 and Antigravity CLI 1.6.5. The extension uses proposed APIs that can change between releases.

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

1. [Download antigravity-harness-0.4.1.vsix](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.4.1/antigravity-harness-0.4.1.vsix). On the [Release page](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.4.1), choose the **.vsix** file under **Assets**. Leave it intact.
2. In VS Code press **Ctrl+Shift+P**, run **Extensions: Install from VSIX...** and select the downloaded file.
3. Press **Ctrl+Shift+X** and search for `@id:local-bridge.antigravity-harness`. Check that **0.4.1** is installed and enabled.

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

## Using the controls

### Models and usage

![Gemini model list showing thinking level and context capacity](docs/images/models.png)

Click the model name to switch models. Click the adjacent thinking level to adjust it or pin a model. The dashboard icon next to **Request Review** opens **Models & Usage**. Choose **View Usage** for quota and context or **Refresh Models** after changing plans. Available models and context capacity depend on the CLI and account.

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

Run `Get-FileHash .\antigravity-harness-0.4.1.vsix -Algorithm SHA256` in PowerShell from the download folder.

Use Node.js 20+ and Python 3.10+ from the repository root. The tests use local fixtures and do not need an account.

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs
python pack.py
```

The packaging script writes the VSIX into the repository root. Rebuilding can change ZIP timestamps.

Expected SHA-256 for the published 0.4.1 VSIX

```
f2d8cbaea9b5a0c67d927be14e1f6fca30e50b714a5e85b038b8258d81f9744e
```

</details>
