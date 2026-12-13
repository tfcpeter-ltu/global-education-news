# LTU 雅思收款串接：已連線，收款關閉

2026-12-07 使用者明確選定 **LTU 網路書局 / MS3851175934**，藍新帳號管理公司為布萊斯教育有限公司。沒有沿用舊專案的 MS3521383927。官方文件：線上交易─幕前支付技術串接手冊 NDNF-1.2.6（2026-10-01），程式版本2.3，來源為[藍新官方文件下載頁](https://www.newebpay.com/website/Page/content/download_api)。

## 安全保存

在已登入商店的可見金鑰欄位讀取既有 HashKey/HashIV，僅放在操作記憶體，未輸出明文、未更換商店金鑰。以既有伺服器 RSA-4096 OAEP/SHA-256 公鑰加密，明文暫存隨後清除。密文存入非公開 schema `ielts_private.payment_config`，私鑰保留在 Supabase Vault。解密只在伺服器記憶體內進行；前端、聊天、OneDrive及Git原始碼皆不含商店金鑰。未將密文寫進本文件。

`ielts_read_payment_config` 僅 service_role 可執行；一般訪客／會員不可執行或取得設定。私有函式固定用途、空 search_path，不提供通用 Vault 存取。

## 付款與開通

- Edge Function `ielts-payment`：正式gateway `https://core.newebpay.com/MPG/mpg_gateway`，AES256 CBC/PKCS7、SHA256、2.3版、3D信用卡一次付清；不開啟錢包、ATM、分期、BNPL或自動續扣。
- 伺服器核定：1個月3500元/30天，2個月6000元/60天，3個月8000元/90天。客戶端金額、user_id不具權限；會員身份由 auth user 驗證。
- `action=notify` 驗簽、解密、商店、金額、訂單、付款方式、交易序號；資料庫 FOR UPDATE＋唯一付款訂單會員＋唯一交易序號，原子寫入會員及paid狀態。相同通知不重複延長。
- 合法付款通知延遲送達不會只因結帳期限逾期就丟棄。若重購，週期接續現有會員期限。
- `action=return` 只以303導回狀態頁，不開通會員。頁面顯示已返回不能當成付款成功。
- 會員／訂單表啟用RLS，只能讀自己的；會員無寫入／自行開通權。權限清單由已付款且有效期內的會員紀錄計算，不從demo、query參數或localStorage宣告。
- Notify/Return 隨交易API提供不同action網址，不修改共用商店的全域回呼設定。

## 目前公開狀態及驗證

真實GET `.../functions/v1/ielts-payment?action=status` 回傳 configured=true、checkout_enabled=false、environment=production、正確商店代號。未登入的access為401。實際資料庫核對：orders=0、memberships=0；兩表RLS=true；anon/member均不能讀取金鑰RPC，member不能執行開通RPC。

`node scripts/test-ielts-payment.mjs` 以假金鑰、假資料、mock fetch 驗證三種價款的加解密／簽章、價格不可竄改、商店固定、Return不可開通、偽造簽章攔截、receipt mismatch、重複通知、身份與期限／方案功能；不連金流、不建立生產測試帳號或生產假訂單。

收款開關明確維持關閉，遵守不實際扣款要求。公開 `/ielts-ai-test/checkout.html` 可查看商店／會員狀態，付款按鈕停用。沒有進行真實付款與真實通知開通的端到端驗收，不宣稱已完成該項。各工具目前仍為免費Beta／方案預覽；尚未把靜態預覽頁當成收費權限隔離。雲端AI免費期限與次數未修改，沒有升級資料庫、新增付費服務或自動加購。

生產資料庫沿用現有免費 Student Portal `amaslsruxvgwpruykhmp`。原暫停的 IELTS 專案未恢復。Schema原始碼：`docs/ielts-payment-schema-20261207.sql`；金流與會員程式：`supabase/functions/ielts-payment/`。
