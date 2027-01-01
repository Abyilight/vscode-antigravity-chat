# Changes since 0.4.1

## 0.7.0 — Open in Agents

Select **This Computer → Antigravity (Local) → Chat** in a new Agents session. The extension registers a loopback host for standalone conversations. History is separate from the editor. Use editor Chat to work with project files.

在獨立視窗切換至 **Antigravity (Local)**，即可開始無工作區對話，並從 **Chats** 恢復歷史。專案工作請用原本的編輯器 Chat。

[Environment](docs/images/agents-environment.jpeg) · [Models](docs/images/agents-models.jpeg) · [History](docs/images/agents-history.jpeg) · [WebSocket dependency and license](bridge/vendor/ws/LICENSE)

## 0.6.0 — Paid model previews

See paid options in the main model picker. The bridge only forwards requests to models confirmed by the CLI. Refresh after upgrading.

主選單列出四款付費預覽。升級後重新整理，CLI 確認可用的模型會替換同名預覽。

[Picker](docs/images/paid-models.jpeg) · [Plans](docs/images/plan-details.jpeg)

## 0.5.0 — Add Models

The **+** button beside Antigravity opens VS Code’s language model manager. Existing editor sessions retain their identifiers through a compatibility mapping.

模型選單頂部的「＋」可開啟 VS Code 的模型管理頁，保留舊版編輯器對話。

[Add Models](docs/images/add-models.jpeg) · [Providers](docs/images/providers.jpeg)
