**[⬇ 直接下載 Windows 安裝包 v0.4.1（VSIX）](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.4.1/antigravity-harness-0.4.1.vsix)** · [Release 頁面](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.4.1) · [English](README.md)

# Antigravity for VS Code Chat

這個非官方擴充套件透過 ACP 連接本機的 Google Antigravity CLI。安裝後，在 VS Code 內建 Chat 下方點目前的代理名稱，就能選擇 **Antigravity**。

![VS Code Chat 下方的代理選單，Antigravity 在 Local 下方](docs/images/harness.png)

*以下為較早版本的實際操作截圖。0.4.1 的模型頁籤已改名為 Antigravity，模式和權限選項的順序與說明文字略有調整。*

## 1. 安裝並登入 Google Antigravity CLI

請使用 Windows 桌面版 VS Code 1.151.0 以上的 1.x 版本。已測試 VS Code 1.151.1 和 Antigravity CLI 1.6.5。擴充使用實驗性 API，更新 VS Code 後相容性可能改變。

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

1. [下載 antigravity-harness-0.4.1.vsix](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.4.1/antigravity-harness-0.4.1.vsix)。從 GitHub Release 頁下載時，請在 **Assets** 選副檔名為 **.vsix** 的檔案，無需解壓縮。Source code 是原始碼。
2. 在 VS Code 按 **Ctrl+Shift+P**，搜尋並執行 **Extensions: Install from VSIX...**。
3. 選取剛下載的檔案。按 **Ctrl+Shift+X**，搜尋 `@id:local-bridge.antigravity-harness`，確認版本為 **0.4.1** 且已啟用。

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

   ![模型清單與思考強度](docs/images/models.png)

4. 初次測試建議保留 **Interactive** 和 **Request Review**。輸入「只回覆 OK，請勿使用工具或讀取檔案」。收到回覆即代表連線成功，測試會使用 Google 帳號配額。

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
Get-FileHash .\antigravity-harness-0.4.1.vsix -Algorithm SHA256
```

v0.4.1 安裝包的雜湊值如下，英文字母大小寫不影響比對。

```text
f2d8cbaea9b5a0c67d927be14e1f6fca30e50b714a5e85b038b8258d81f9744e
```

</details>
