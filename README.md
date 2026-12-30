# Antigravity for VS Code Chat

Run Google Antigravity CLI directly in the VS Code Chat harness picker. This unofficial Windows extension connects to the local CLI over ACP. No Google credentials or CLI binaries are included.

## Install 0.4.1

1. Install the [Antigravity CLI](https://antigravity.google/) and sign in. Check that `%USERPROFILE%\.gemini\bin\agy.exe` exists. Tested with CLI 1.6.5 and VS Code 1.151.1.
2. [Download the VSIX](./antigravity-harness-0.4.1.vsix) and run **Extensions: Install from VSIX** in VS Code.
3. Run **Preferences: Configure Runtime Arguments**. Add `local-bridge.antigravity-harness` to the `enable-proposed-api` array in argv.json. Preserve your other entries. If the property is missing, add the following property inside the existing JSON object.

   ```json
   "enable-proposed-api": ["local-bridge.antigravity-harness"]
   ```
4. Fully restart VS Code. Open a trusted local folder, start a new chat and select **Antigravity**.

## What to expect

- Pick a model and thinking level. **Models & Usage** shows quota, context and a model refresh action. The CLI determines actual model availability.
- Use Interactive, Plan, Ask or Autopilot. Ask and Autopilot use prompt instructions. Ask is not a security sandbox.
- Request Review respects your CLI rules. Turbo allows unrestricted actions for one confirmed turn. Only enable it if you understand the risks.
- Prompts and attached data are processed by Google through your signed-in CLI. In multi-root workspaces the extension uses the first local folder.
- Experimental VS Code APIs may change. See the [繁體中文使用與移除說明](bridge/README.md) for details.

## Test and package

Use Node.js 20+ and Python 3.10+ from the repository root. The tests use local fixtures and do not need an account.

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs
python pack.py
```

The packaging script writes the VSIX into the repository root. Rebuilding can change ZIP timestamps.

Original 0.4.1 VSIX SHA-256

```
f2d8cbaea9b5a0c67d927be14e1f6fca30e50b714a5e85b038b8258d81f9744e
```
