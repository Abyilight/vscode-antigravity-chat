**[⬇ 直接下載 Windows 安裝包 v0.7.0（VSIX）](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix)** · [更新紀錄](CHANGELOG.md) · [English](README.md)

# Antigravity for VS Code Chat

在 VS Code 側欄用 **Chat → Antigravity** 處理已開啟的本機專案。想開獨立對話，請用 **Open in Agents → New Session → This Computer → Antigravity (Local)**。這個非官方 Windows 擴充使用本機的 Google Antigravity CLI。

[查看本次更新](CHANGELOG.md) · [直接看環境選單](docs/images/agents-environment.jpeg) · [代理與模型](docs/images/agents-models.jpeg)

## 交給 AI Agent 安裝

將下面整段複製給能在這台 Windows 電腦執行命令、讀寫檔案的 Agent。Google 登入由你本人完成。

[複製中文提示詞](INSTALL-AGENT.zh-TW.txt) · [English prompt](INSTALL-AGENT.txt)

<details>
<summary>展開後按程式碼區右上角的複製按鈕</summary>

```text
請在我目前的 Windows 電腦上實際安裝並驗證 Antigravity for VS Code Chat 0.7.0（非官方擴充），直接執行可完成的步驟。若你無法操作本機，請明確告知，勿安裝到雲端、WSL 或遠端主機。

安裝包 https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix
SHA-256 cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
擴充 ID local-bridge.antigravity-harness

1. 找出我使用的 VS Code 桌面正式版、code.cmd 和使用者設定檔，支援自訂安裝路徑。確認版本為 1.151.0 以上的 1.x。檢查已裝版本，同版跳過安裝，較新版不要降級。
2. 檢查 %USERPROFILE%\.gemini\bin\agy.exe。若缺少，依 Google 官方 Windows CLI 指南安裝並核對路徑。執行 agy --version 和 agy login --status。需要登入時讓我親自完成 Google 登入，不要索取或輸出憑證。可以先完成其餘步驟。
3. 如需安裝，將上述 VSIX 下載到臨時目錄，用 Get-FileHash -Algorithm SHA256 核對。核對失敗就停止，勿安裝。用找到的 code.cmd 執行 --install-extension "<VSIX 完整路徑>"，檢查退出碼。
4. 找到該 VS Code 的 argv.json（通常是 %USERPROFILE%\.vscode\argv.json）。變更前先備份，保留 JSONC 註解及其他設定。在 enable-proposed-api 陣列僅追加上述擴充 ID 一次，缺少時建立。勿使用萬用字元、修改 VS Code 程式檔或開啟 Turbo。
5. 用 --list-extensions --show-versions 核對 ID 和版本，重新讀取 argv.json 驗證。若需重啟，保護未儲存工作，先取得同意再完整退出並重開 VS Code。若重啟會中斷你自己，告訴我手動重啟的步驟。
6. 可操作介面時，在受信任的本機資料夾開新 Chat，確認代理選單中有 Antigravity、可用模型及 Request Review。不要傳送專案資料。最後分別回報安裝、設定、登入、重啟和介面驗證結果，列出備份路徑及待辦，未驗證的項目請註明。

7. 從 Open in Agents 開啟 New Session，點左邊的 This Computer，選 Antigravity (Local)，確認顯示 Connected。工作區選 Chat，確認右邊自動選取 Antigravity 並列出 Gemini 模型。獨立環境只支援無工作區對話，請分別回報兩個介面的結果。未經同意請勿發送測試訊息或變更使用者的連線設定。

Google CLI 指南 https://antigravity.google/docs/getting-started/?app=antigravity&tab=cli
```

</details>

![VS Code Chat 下方的代理選單，Antigravity 在 Local 下方](docs/images/harness.png)

*部分側欄截圖取自舊版。以下的 Agents 截圖取自 0.7.0。*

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

1. [下載 antigravity-harness-0.7.0.vsix](https://raw.githubusercontent.com/Abyilight/vscode-antigravity-chat/main/antigravity-harness-0.7.0.vsix)。請保留 .vsix 副檔名，無需解壓縮。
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

儲存後，關閉所有 VS Code 視窗，再重新啟動 VS Code，讓啟動參數生效。

## 4. 開始第一段對話

1. 開啟你信任的本機資料夾，在 **Chat** 按 **＋** 開新對話。
2. 點輸入框下方目前的代理名稱，例如 **Copilot** 或 **Local**，再選 **Antigravity**。
3. 選擇可用的模型。點旁邊的 **High · 1M** 可以調整思考強度，或用圖釘固定模型。1M 是 CLI 回報的上下文容量。

   ![模型清單與思考強度](docs/images/pro-ultra.jpeg)

4. 初次測試建議保留 **Interactive** 和 **Request Review**。輸入「只回覆 OK，請勿使用工具或讀取檔案」。收到回覆即代表連線成功，測試會使用 Google 帳號配額。

## 5. 使用 Open in Agents

1. 按頂部的 **Open in Agents → New Session**。點輸入框左邊的 **This Computer**，選顯示 Connected 的 **Antigravity (Local)**。

   ![本機環境選單](docs/images/agents-environment.jpeg)

2. 中間選 **Chat**。這個環境只有一個代理，右邊的 **Antigravity** 會自動選取並顯示灰色。點右下角的 Gemini 名稱切換模型。

   ![Agents 模型選單](docs/images/agents-models.jpeg)

3. 在左邊的 **Chats** [重開對話](docs/images/agents-history.jpeg)。切換回 **This Computer** 可繼續使用原有代理。若找不到環境，等工作完成再重新載入 Agents，並確認該視窗啟用了擴充套件和 `chat.remoteAgentHostsEnabled`。

獨立對話使用空白目錄和 CLI 預設權限。需要讀寫專案時，請用編輯器側欄 Chat。兩者的歷史分開保存。這個環境只監聽 127.0.0.1，每次啟動都產生新的連線憑證。提示詞和附件交給 Google CLI 處理。關閉 Agents 可能中斷正在產生的回覆。

## 模型、付費方案和「＋」

點模型名稱，從 **Paid plan** 項目預覽 Gemini Carbon、Gemini Neon、Claude Opus 5.5 和 Claude Sonnet 5.5。未開通時會在本機攔截傳送。升級後執行 **Antigravity Chat: Refresh Models**，實際可用的模型由 CLI 確認。[方案詳情](docs/images/plan-details.jpeg)

模型選單頂部的 **＋** 會開啟 [Language Models → Add Models](docs/images/providers.jpeg)。新增 VS Code 供應商不會改變 Google 訂閱。

## 常用操作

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

[更多功能、附件與移除方式](bridge/README.md)

<details>
<summary>驗證安裝包的 SHA-256</summary>

在下載資料夾內開啟 PowerShell，執行以下指令。

```powershell
Get-FileHash .\antigravity-harness-0.7.0.vsix -Algorithm SHA256
```

v0.7.0 安裝包的雜湊值如下，英文字母大小寫不影響比對。

```text
cb81bb92a7f402cacf2247e68856d25cc4001f0e98b0132e095cd6191e2360f7
```

</details>

## 從原始碼測試及打包

使用 Node.js 20 以上和 Python 3.10 以上，在專案根目錄執行下列指令。重新打包可能改變 ZIP 時間戳記及檔案雜湊。

```sh
node --test verify.cjs testcontrols.cjs test3.cjs test4.cjs test5.cjs test6.cjs
python pack.py
```
