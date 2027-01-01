# Changelog · 更新紀錄

**[Download v0.7.0 for Windows / 下載 Windows 安裝包](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix)** · [Release](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0) · [English](README.md) · [繁體中文](README.zh-TW.md)

## v0.7.0 · Open in Agents

Previously using v0.4.1? Install this VSIX in the same VS Code profile and keep the existing `local-bridge.antigravity-harness` entry in `enable-proposed-api`. This release includes the model picker changes in v0.5.0 and v0.6.0 below.

從舊版升級時，請在原本的 VS Code 設定檔安裝新版 VSIX，保留原有的擴充 ID。v0.7.0 已包含下方兩版的「＋」按鈕和付費模型預覽。

- **Standalone chat** — In **Open in Agents → New Session**, switch the left **This Computer** menu to **Antigravity (Local)**. Wait for **Connected**, select **Chat** and choose a model. Resume conversations under **Chats**.
- **獨立對話** — 在 **Open in Agents → New Session**，從左側 **This Computer** 切換至 **Antigravity (Local)**。顯示 **Connected** 後，中間選 **Chat**，右下角選模型。從 **Chats** 重開對話。
- **Project files** — Use **Chat → Antigravity** in the editor. The standalone environment uses a separate empty directory and keeps its own history.
- **專案檔案** — 請在編輯器側欄選 **Chat → Antigravity**。獨立視窗使用單獨的空白目錄，分開保存歷史記錄。

[Environment](docs/images/agents-environment.jpeg) · [Models](docs/images/agents-models.jpeg) · [History](docs/images/agents-history.jpeg) · [WebSocket license](bridge/vendor/ws/LICENSE)

**VSIX SHA-256**

`cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7`

## v0.6.0 · Paid model previews

See paid options in the model picker. The bridge only forwards requests to models confirmed by the CLI. Refresh after upgrading.

模型選單可列出四款付費模型的預覽。升級後重新整理，CLI 確認可用的模型會替換同名預覽。

[Picker](docs/images/paid-models.jpeg) · [Plans](docs/images/plan-details.jpeg)

## v0.5.0 · Add Models

The **+** button beside Antigravity opens VS Code’s language model manager. Existing editor sessions retain their identifiers through a compatibility mapping.

模型選單頂部的「＋」可開啟 VS Code 的模型管理頁，保留舊版編輯器對話。

[Add Models](docs/images/add-models.jpeg) · [Providers](docs/images/providers.jpeg)
