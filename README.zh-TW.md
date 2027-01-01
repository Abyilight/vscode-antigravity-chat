**[⬇ 下載 v0.7.0 Windows 安裝包（VSIX）](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix)** · [GitHub Release](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0) · [English](README.md)

# Antigravity for VS Code Chat

這個非官方 Windows 擴充套件讓你在 VS Code 使用已登入的 Google Antigravity CLI。v0.7.0 新增獨立 **Agents** 視窗支援，沿用原本的側欄 Chat。

| 想做什麼 | 從哪裡開啟 | 歷史記錄 |
| --- | --- | --- |
| 處理本機專案 | 在受信任的資料夾開 **Chat**，從輸入框下方選 **Antigravity** | 編輯器的 **Sessions** |
| 單獨聊天 | **Open in Agents → New Session → This Computer → Antigravity (Local) → Chat** | 獨立視窗的 **Chats** |

**在 Agents 只看到 Copilot、Claude 和 Codex？** 點輸入框左上方的 **This Computer**，切換至顯示 **Connected** 的 **Antigravity (Local)**。中間選 **Chat** 後，右邊會自動選好 **Antigravity**。[環境選單截圖](docs/images/agents-environment.jpeg) · [模型選單截圖](docs/images/agents-models.jpeg)

[手動安裝](#install) · [Open in Agents 圖解](#agents) · [更新紀錄](CHANGELOG.md) · [安裝包驗證](#verify)

## 交給 AI Agent 安裝

將下面整段複製給能在這台 Windows 電腦執行命令、讀寫檔案的 Agent。Google 登入由你本人完成。

[複製中文提示詞](INSTALL-AGENT.zh-TW.txt) · [English prompt](INSTALL-AGENT.txt)

<details>
<summary>展開後按程式碼區右上角的複製按鈕</summary>

```text
請在我目前的 Windows 電腦上實際安裝並驗證 Antigravity for VS Code Chat 0.7.0（非官方擴充），直接執行可完成的步驟。若你無法操作本機，請明確告知，勿安裝到雲端、WSL 或遠端主機。

安裝包 https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix
SHA-256 cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
擴充 ID local-bridge.antigravity-harness

1. 找出使用中的 VS Code 桌面正式版、code.cmd 及使用者設定檔，包含自訂路徑。確認版本為 1.151.0 以上的 1.x。用 --list-extensions --show-versions 查詢上述 ID。同版跳過安裝，較新版不要降級。
2. 檢查 %USERPROFILE%\.gemini\bin\agy.exe。若缺少，依 Google 官方 Windows CLI 指南安裝並核對路徑。執行 agy --version 和 agy login --status。需要登入時讓我親自完成 Google 登入，不要索取或輸出憑證。可以先完成其餘步驟。
3. 若需安裝或升級，從上述 GitHub Release 下載 .vsix 到臨時目錄，使用 Get-FileHash -Algorithm SHA256 核對。若不符就停止。執行 code.cmd --install-extension "<VSIX 完整路徑>" 並檢查退出碼。使用具名設定檔時，查詢、安裝和驗證都加上 --profile "<設定檔名稱>"。
4. 找到該 VS Code 的 argv.json（通常是 %USERPROFILE%\.vscode\argv.json）。變更前先備份，保留 JSONC 註解及其他設定。在 enable-proposed-api 陣列僅追加上述擴充 ID 一次，缺少時建立。勿使用萬用字元、修改 VS Code 程式檔或開啟 Turbo。
5. 重新核對版本及 argv.json。若需要重啟，先保護未儲存的工作，取得同意後才完整退出並重開 VS Code。若重啟會中斷目前的任務，提供手動重啟步驟。
6. 僅在獲准操作介面時執行下列兩項檢查。不要傳送測試訊息、專案資料或變更連線設定。
   a. 編輯器側欄：在受信任的本機資料夾開新 Chat，選 Antigravity，確認可用模型、模型選單上方的「＋」及 Request Review。Paid plan 項目是預覽，實際清單依帳號而異。
   b. 獨立視窗：Open in Agents → New Session → 左側 This Computer → Antigravity (Local)。等到 Connected，中間選 Chat，確認右邊自動選取 Antigravity 並能打開模型清單。這個環境只支援無工作區對話。
7. 分別回報安裝版本、設定、登入狀態、重啟及兩項介面檢查結果，附上備份路徑，標示未驗證的項目。

Google CLI 指南 https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli
```

</details>

<a id="install"></a>

## 1. 安裝並登入 Google Antigravity CLI

請使用 Windows 桌面版 VS Code 1.151.0 以上的 1.x 版本。已測試 VS Code 1.151.1 和 Antigravity CLI 1.6.7。擴充使用實驗性 API，更新 VS Code 後相容性可能改變。

依照 [Google 官方 CLI 安裝指南](https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli) 選擇 Windows 的安裝方式。安裝完成後，開啟新的 PowerShell 視窗，逐行執行以下指令。

```powershell
$agy = Join-Path $HOME ".gemini\bin\agy.exe"
Test-Path $agy
& $agy --version
& $agy login --status
```

- `Test-Path` 應該回傳 `True`。若出現 `False`，請先確認 CLI 安裝在 `%USERPROFILE%\.gemini\bin\agy.exe`。
- 第二個檢查會顯示 CLI 版本。最後一行會檢查登入狀態。
- 若尚未登入，執行 `& $agy login`，依照提示完成 Google 登入，再執行 `& $agy login --status` 確認。

## 2. 安裝 VSIX

1. [下載 antigravity-harness-0.7.0.vsix](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix)。也可在 [v0.7.0 Release](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0) 的 **Assets** 選擇 `.vsix`。保留副檔名，無需解壓縮。
2. 在 VS Code 按 **Ctrl+Shift+P**，搜尋並執行 **Extensions: Install from VSIX...**。
3. 選取剛下載的檔案。按 **Ctrl+Shift+X**，搜尋 `@id:local-bridge.antigravity-harness`，確認版本為 **0.7.0** 且已啟用。

## 3. 允許此擴充使用實驗性 API

按 **Ctrl+Shift+P**，執行 **Preferences: Configure Runtime Arguments**，確認開啟的檔案是 `argv.json`。

**如果原本只有空白設定**，可使用以下內容。

```json
{
  "enable-proposed-api": ["local-bridge.antigravity-harness"]
}
```

**如果已經有其他設定**，保留原有內容，把 `enable-proposed-api` 加在同一對大括號內，屬性之間以逗號分隔。若已有這個陣列，只需在最後加上 `"local-bridge.antigravity-harness"` 一次，保留原有的擴充 ID。

儲存檔案，等進行中的工作完成後，完整退出並重啟 VS Code。若從舊版升級，保留既有的擴充 ID，重開原本的對話即可。若選單尚未更新，請在 Agents 視窗重新載入。

## 4. 開始第一段對話

1. 開啟你信任的本機資料夾，在 **Chat** 按 **＋** 開新對話。
2. 點輸入框下方目前的代理名稱，例如 **Copilot** 或 **Local**，再選 **Antigravity**。

   ![側欄 Chat 的代理選單](docs/images/harness.png)

   *側欄選單的外觀會隨 VS Code 版本而異。下方獨立 Agents 視窗的截圖取自 v0.7.0。*

3. 選擇可用的模型。點旁邊的 **Medium · 1M** 等選項調整思考強度，或用圖釘固定模型。1M 是截圖中 CLI 回報的上下文容量。

   ![模型清單與思考強度](docs/images/pro-ultra.jpeg)

4. 初次測試建議保留 **Interactive** 和 **Request Review**。輸入「只回覆 OK，請勿使用工具或讀取檔案」。收到回覆即代表連線成功，測試會使用 Google 帳號配額。

<a id="agents"></a>

## 5. 使用 Open in Agents

1. 按頂部的 **Open in Agents → New Session**。點輸入框左邊的 **This Computer**，選顯示 Connected 的 **Antigravity (Local)**。

   ![本機環境選單](docs/images/agents-environment.jpeg)

2. 中間選 **Chat**。這個環境只有一個代理，右邊的 **Antigravity** 會自動選取並顯示灰色。點右下角的 Gemini 名稱切換模型。

   ![Agents 模型選單](docs/images/agents-models.jpeg)

3. 在左邊的 **Chats** [重開對話](docs/images/agents-history.jpeg)。切換回 **This Computer** 可繼續使用原有代理。若找不到環境，等工作完成再重新載入 Agents，並確認該視窗啟用了擴充套件和 `chat.remoteAgentHostsEnabled`。

獨立對話使用空白目錄和 CLI 預設權限。需要讀寫專案時，請用編輯器側欄 Chat。兩者的歷史分開保存。這個環境只監聽 127.0.0.1，每次啟動都產生新的連線憑證。提示詞和附件交給 Google CLI 處理。關閉 Agents 可能中斷正在產生的回覆。

[下載繁體中文離線圖解](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/v0.7.0/docs/Open-in-Agents.html)（存成 HTML 後開啟，內含環境、模型和歷史記錄截圖）。

## 模型、付費方案和「＋」

點模型名稱，可在 **Paid plan** 項目預覽 Gemini Carbon、Gemini Neon、Claude Opus 5.5 和 Claude Sonnet 5.5。未開通時會在本機攔截傳送。升級後執行 **Antigravity Chat: Refresh Models**，實際可用的模型由 CLI 確認。[方案詳情](docs/images/plan-details.jpeg)

模型選單頂部的 **＋** 會開啟 [Language Models → Add Models](docs/images/providers.jpeg)。若看不到「＋」，按 **Ctrl+Shift+P** 執行 **Antigravity Chat: Add Models...**。加入供應商不會變更 Google 訂閱。

[查看「＋」位置](docs/images/add-models.jpeg) · [付費模型清單](docs/images/paid-models.jpeg)

## 側欄 Chat 的模式與權限

![互動、提問、規劃與自主完成模式](docs/images/modes.png)

**Interactive** 適合逐步協作，**Plan** 先規劃，**Ask** 要求只回答問題，**Autopilot** 要求完成任務並驗證。後兩者透過提示詞實作，Ask 會拒絕工具核准要求，但無法保證唯讀。

![本機權限選單與停用的 Auto](docs/images/permissions.png)

**Request Review** 遵循 CLI 現有審核規則。**Accept Edits** 會自動同意工作區編輯。**Auto** 需要終端沙箱。**Turbo** 每回合確認一次，確認後可執行不受限制的命令及修改工作區外檔案。

提示詞與附件交由已登入的 Google CLI 處理。此擴充限本機工作區使用，多根工作區以第一個資料夾為準。

## 常見問題

| 遇到的情況 | 建議檢查 |
| --- | --- |
| 找不到 Antigravity | 檢查擴充是否啟用、`argv.json` 的 ID 是否正確，完全退出 VS Code 後重開新對話。 |
| 模型清單沒有更新 | 確認 CLI 登入狀態，點權限右側儀表圖示 → **Models & Usage → Refresh Models**。可用模型依 Google 帳號方案和 CLI 回報而定。 |
| 想看剩餘配額 | 選 **Models & Usage → View Usage**。收到回覆後也可查看目前對話的上下文用量。 |
| 發送失敗 | 在 **View → Output** 選擇 **Antigravity · Chat bridge**，查看模型和連線紀錄。 |

要解除安裝，請移除擴充套件，從啟動參數中只刪除它的 ID，然後重啟 VS Code。[更多功能、附件與還原方式](bridge/README.md)

<a id="verify"></a>

<details>
<summary>驗證安裝包的 SHA-256</summary>

安裝前，在下載資料夾內開啟 PowerShell，執行以下指令。

```powershell
Get-FileHash .\antigravity-harness-0.7.0.vsix -Algorithm SHA256
```

v0.7.0 安裝包的雜湊值如下，英文字母大小寫不影響比對。

```text
cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
```

</details>

## 從原始碼測試及打包

使用 Node.js 20 以上和 Python 3.10 以上，在專案根目錄執行下列指令。如需重現已發布版本的原始碼，請使用 [v0.7.0 標籤](https://github.com/Abyilight/vscode-antigravity-chat/tree/v0.7.0)。打包會寫入專案根目錄的同名 VSIX。請在獨立的原始碼副本操作，ZIP 時間戳記可能使雜湊值不同。

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs test5.cjs test6.cjs
python pack.py
```
