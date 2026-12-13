# LTU IELTS AI Learning 雲端 AI 複習

## 已完成

- 已撤銷 2026-12-06 未保存的 Codex 金鑰，未動其他舊金鑰。
- 替代金鑰依官方選擇器選定的 LTU 組織／專案建立，並只在本機 OneDrive 外的核准 env 檔保存。公開原始碼、本文與聊天不包含金鑰。
- 一次實際 OpenAI Responses API 驗證成功：gpt-4.1-mini-2025-04-14、輸入 391 tokens、輸出 400 tokens，結構化複習包含 2 個優先項目與 5 個單字。無自動重試。
- 在現有免費 Global Education News Student Portal 專案 amaslsruxvgwpruykhmp 部署 ielts-ai-review v3。原 ndtgyxquvoypswjgkbwp 仍暫停；未恢復、升級、另建資料庫或更動收費設定。
- 正式前端提交 54b86b6ebd588a323cc6f69728454d60824415c3。使用現有免費學生帳號，複習結果可跨裝置查看及自行刪除。原始練習文字不寫入複習資料表，只傳送到 OpenAI；資料表保存結果、主題、狀態與輸入雜湊。

## 免費用量保護

- 帳務頁已確認 US$200 獲贈點數，至 2026-12-30 到期，Auto-reload OFF，餘額用完後停止 API 請求。
- 伺服器固定使用輕量模型、輸入上限 8,000 字元、輸出上限 1,800 tokens，不使用搜尋或其他計費工具。
- 每位已驗證會員每日最多 3 次嘗試，全站本期最多 500 次預約。包含失敗嘗試，不做自動重試。
- 硬性停止時間 2026-12-30 12:45 UTC（台灣 20:45），早於免費額度到期。
- 伺服器限定驗證會員身份；不信任前端傳入的 user_id 或付費方案。預約 RPC 只有 service_role 可呼叫，SECURITY INVOKER。
- 以交易鎖原子化限制用量。獨立服務端 ledger 防止刪除結果後重置額度。
- 所有儲存資料表啟用 RLS；結果只能由擁有者讀取／刪除。ledger 不給前端任何權限。安全 advisor 的 ledger「RLS enabled no policy」為刻意封鎖所有前端角色的資訊提示。

## 驗證與限制

模擬測試通過：未登入、未驗證帳號、來源限制、過大輸入、到期、缺少金鑰、用量限制、快取回傳、不重複呼叫、API 失敗與不合法輸出、保存失敗警告。既有價格／方案與本機複習測試通過。

正式資料庫唯讀檢查確認：RLS、僅擁有者條件、匿名無讀取權限、一般會員無預約 RPC／ledger 權限、函式非 SECURITY DEFINER、原子用量限制存在。

自動審核拒絕在正式資料庫建立臨時測試帳號，即使預計 rollback 仍可能觸發外部副作用。未執行該測試，未改用間接方式繞過；不宣稱已完成兩個真實帳號的端到端隔離測試。

## 安全啟用完成

不需要使用者手動貼上。雲端接收私鑰由 Edge Function 在伺服器端生成並存入現有 Supabase Vault，只有公開接收金鑰回傳給本機。核准本機 env 檔中的同一把 API 金鑰以 RSA-OAEP SHA-256 加密後，僅密文經連線工具寫入專用非公開 ielts_private schema。API 金鑰只在伺服器記憶體中解密，不出現在公開程式、聊天或工具輸出。未建立第二把替代 API 金鑰。

專用 private schema 與兩個公開 invoker RPC 均拒絕 anon／authenticated，只有 service_role 可執行。需要升權的 Vault 操作封裝在非公開 schema 的固定用途 definer 函式，沒有一般使用者可執行的 definer 函式，也不開放任意 Vault secret ID 查詢。公開 receiver 只回傳 public JWK 的 kty/n/e；完成設定後只回傳 configured:true。

端點已回傳 enabled:true；未登入 POST 回傳 401。已使用瀏覽器保存的既有會員正常登入，產生一筆不含個資的示範複習，成功保存。重新載入頁面後能從雲端歷史重新開啟該筆結果；資料庫唯讀統計確認 completed_reviews=1、reserved_calls=1。沒有建立測試帳號，沒有讀取或輸出會員密碼／登入 token。

私密資料測試：加密往返、receiver 不回傳私鑰、設定後關閉公開接收、快取與到期測試均通過。正式權限唯讀檢查確認一般會員不能讀取 credential table、進入 private schema、初始化或讀取 key context。
