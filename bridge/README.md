# Antigravity for VS Code Chat v0.7.0

**[下載 Windows VSIX](https://github.com/Abyilight/vscode-antigravity-chat/releases/download/v0.7.0/antigravity-harness-0.7.0.vsix)** · [GitHub Release](https://github.com/Abyilight/vscode-antigravity-chat/releases/tag/v0.7.0) · [繁體中文安裝指南](https://github.com/Abyilight/vscode-antigravity-chat/blob/main/README.zh-TW.md) · [English guide](https://github.com/Abyilight/vscode-antigravity-chat/blob/main/README.md)

編輯器側欄的 **Chat → Antigravity** 可以操作目前的本機專案。獨立視窗請先從 **This Computer** 切換至 **Antigravity (Local)**，再選 **Chat**。[查看環境選單](https://github.com/Abyilight/vscode-antigravity-chat/blob/v0.7.0/docs/images/agents-environment.jpeg)

這個非官方本機擴充透過 Google Antigravity CLI 的 ACP 連線，在 VS Code 內建 Chat 和獨立的 Agents 視窗提供 Antigravity。測試環境為 Windows、VS Code 1.151.1、Antigravity CLI 1.6.7。VS Code 的 chatSessionsProvider、chatParticipantAdditions、chatContextProvider 和 remoteAgentHost 仍屬實驗性 API，更新後可能需要調整。

## 在 Open in Agents 裡使用

1. 按 VS Code 頂部的 **Open in Agents**，再按 **New Session**。
2. 點輸入框左上角的 **This Computer**，選 **Antigravity (Local)**。初次載入請等幾秒，連線狀態會顯示 Connected。
3. 中間的工作區選 **Chat**。右邊會自動顯示 **Antigravity**，因為這個環境只有一個代理。點右下的 Gemini 名稱就能選模型，旁邊能調整思考強度。左側 **Chats** 可重開對話。

這個環境只提供無工作區的對話，使用獨立的空白目錄。沒有掛載編輯器開著的專案，也沒有開放終端機或檔案服務。要讓 Antigravity 直接處理已開啟專案，請使用編輯器的 Chat → Antigravity。兩個介面的歷史分開管理。原有的 This Computer 保留 Copilot、Claude、Codex。

擴充套件使用 [VS Code 的 remoteAgentHost 介面](https://github.com/microsoft/vscode/blob/main/src/vscode-dts/vscode.proposed.remoteAgentHost.d.ts) 註冊獨立環境，無須改動 VS Code 安裝檔。Agents 視窗開啟期間，服務只監聽 127.0.0.1，連線憑證每次啟動重建。送出的文字和圖片依 Google CLI 的登入與服務設定處理。本機保存最近 100 筆對話的識別碼、標題、時間及模型，重新開啟時由 CLI 載入內容。使用 CLI 預設的權限模式。關閉視窗會中斷這個環境尚未完成的回覆。

如果剛更新後選單沒有出現，請等進行中的工作結束，在 **Agents 視窗** 重新載入。另請確認此擴充有啟用、VS Code 允許此擴充使用提案 API，且 chat.remoteAgentHostsEnabled 已啟用。重新選 This Computer 可回到原來的環境。

## 付費模型預覽

點聊天輸入框下方的模型名稱，在 **Antigravity** 分頁就能看到可用模型和帶鎖的 **Paid plan** 項目。點付費列右邊的 **›** 可看適用方案和 Google 連結，按 Esc 保留原選擇。直接點整列會切到預覽，按傳送只會在本機顯示提示。點 **Choose an available model** 再切回可用模型。

付費預覽參照 [Google 方案表](https://antigravity.google/docs/models/) 和 Antigravity 桌面版列出 Gemini Carbon、Gemini Neon、Claude Opus 5.5 與 Claude Sonnet 5.5。這些名稱是 v0.7.0 內建的預覽清單。實際使用資格由 Google 帳號方案和 CLI 回報決定。

升級後選 **Models & Usage → Refresh Models**。CLI 確認可用的項目會替換同名預覽，提供實際支援的選項。請選擇已解鎖的模型再傳送。

## 在模型選單新增模型

1. 在 Antigravity 對話點選目前的模型名稱，例如 Gemini Hydrogen。
2. 按彈出選單頂端 **Antigravity 右側的「＋」**，開啟 VS Code 的 Language Models。
3. 按 **Add Models** 選擇供應商。新增的模型由 VS Code 管理，能否用於 Antigravity 對話取決於 Google CLI 實際提供的模型。若 Google 方案已變更，可從 Models & Usage 選 Refresh Models。

v0.7.0 沿用原有的編輯器聊天記錄。升級後請重新載入視窗，再選一次 Antigravity。如果原本開著的對話沒有更新，請從 Sessions 重新開啟。模型與思考強度可能需要重選。

VS Code 1.151.1 依對話類型控制這顆按鈕。此版使用不含主機位址的 `remote-antigravity.acp` 對話識別碼，仍在本機執行 agy.exe，不會建立遠端主機連線。這項相容做法依賴 VS Code 目前的內部行為。若其他版本未顯示「＋」，按 Ctrl+Shift+P 執行 **Antigravity Chat: Add Models...** 也能開啟同一頁。

## 選模型和查看配額

1. 在受信任的本機工作區按 Chat 的「＋」開新對話，再從下方選單選 Antigravity。
2. 直接點模型名稱可以切換模型或搜尋。點旁邊的 High · 1M 可調整 Thinking Level，右上角的圖釘可以把模型加入 Pinned。固定清單由 VS Code 記在目前的使用者設定檔。可用的思考強度以 CLI 回報為準。切換代理後若暫時顯示前一個代理的模型，請在模型清單選一次 Gemini。
3. 在 Request Review 右邊的儀表圖示 Models & Usage 可以直接點選可用模型、檢視 Google 方案、View Usage 和 Refresh Models。Manage Models… 開啟 VS Code 的語言模型管理頁。VS Code 裡加入其他供應商的模型不會改變 Google 方案。也可從 Ctrl+Shift+P 搜尋 Antigravity Chat。開啟 Antigravity 時會透過專用目錄的空白 ACP 工作階段查詢模型。只有經 CLI 確認可用的模型可送出訊息。
4. 測試時 Gemini Helium 和 Gemini Hydrogen 都回報 1,048,576 tokens，擴充套件會隨 usage_update 更新容量，沒有另行截斷對話。這個 CLI 版本未提供手動切換容量。View Usage 顯示帳號剩餘配額、重置時間和這段對話最近回報的上下文用量。對話用量在目前視窗收到回覆後才有資料。VS Code 的上下文指示器採計 CLI 回報的合計值，無法分出輸入與輸出明細。

## 編輯器 Chat 的工作方式和權限

輸入框下方的模式與權限選單使用簡短說明。選「Mode details…」或「Learn more about permissions」可以打開有兩行說明的 VS Code 選擇器，直接切換本次對話設定。標記 Current 的項目是目前選擇。按 Esc 可關閉並保留原有設定。

- Interactive 逐步協作。Plan 使用 Google CLI 的規劃模式。
- Ask 會加入只回答問題的指令，拒絕 CLI 發來的工具核准要求。Autopilot 會要求代理在本次請求內自主完成任務並驗證。這兩項為橋接層指令，沒有 Copilot 的執行引擎。Ask 和 Plan 都不是強制唯讀沙箱，CLI 已允許的操作仍可能執行。
- Request Review 使用 Google CLI 預設審核及現有規則。CLI 請求核准時可以只同意一次或拒絕。桌面 App 和 CLI 的規則分開管理。
- Turbo 要在每次送出時明確確認。該次 Google CLI 可不經進一步確認使用工具、存取網路及工作區外的檔案。執行完畢會結束該 CLI 程序。未設定全域自動核准。
- Auto 需要 CLI 實際提供終端沙箱與 Auto 模式，否則顯示為不可用。Accept Edits 是 CLI 提供的額外選項，僅自動同意工作區編輯。Ask 和 Plan 優先於自動核准。
- 廣播圖示 Remote Connections 提供 VS Code 的 GitHub Environments、Dev Tunnels、遠端視窗和 Google CLI 狀態查詢。主機分享取決於 VS Code、網路和登入狀態。這些入口不會自動分享電腦，也不會把本機 ACP 聊天搬到 Copilot 雲端。遠端工作區本身不支援本擴充。

## 編輯器 Chat 的資料範圍

- 使用 %USERPROFILE%\.gemini\bin\agy.exe 和既有 Google 登入。傳送內容適用 Google 帳號、配額及 CLI 規則。以第一個工作區資料夾執行，未開資料夾時使用專用目錄。
- Agent 可選擇相容的 VS Code 自訂代理。選取後會隨提示詞傳給 Google 該代理的文字指令，不移植它的工具、執行限制或 hooks。請只選擇受信任的代理。
- 「＋」可附加本機圖片、工作區路徑、診斷和文字。工作區檔案以路徑和行號提供給 CLI，請先儲存。附加的本機圖片會傳給 Google，總上限 16 MiB。部分 Copilot 專用附件格式、雲端服務和工具無法由第三方代理接管。
- 用「＋ → Antigravity Sessions」選取同工作區中已經完成的 Antigravity 對話。需要確認才會附加，送出後目前選中的聊天服務會收到該段對話的文字。請先確認服務和資料範圍。VS Code 內建 Sessions 中的 Copilot 對話不會自動轉交 Google，需要時可手動貼上節選。Issue 與 Pull Request 選單依賴 GitHub 登入，擴充會傳遞選中的網址。
- Sessions 可重開歷史。編輯器保存最近 60 筆對話識別碼、標題及狀態，完整歷史由 Google CLI 管理。輸出面板 Antigravity · Chat bridge 可核對實際模型、強度及模式。

## 還原

使用 Extensions: Install from VSIX 選擇先前備份的舊版套件，即可回到前版。若要完全移除，搜尋 @id:local-bridge.antigravity-harness 解除安裝，再用 Preferences: Configure Runtime Arguments 從 enable-proposed-api 清單移除 local-bridge.antigravity-harness。清單若空，移除整個設定項。完整結束並重啟 VS Code。重新安裝需將該擴充 ID 加回清單。
