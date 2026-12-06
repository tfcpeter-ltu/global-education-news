# IELTS 教學流程改版，2026-12-07

## 查核發現

舊 app1.js 的 buildSets / makePassages 以重複模板生成 2,000 個題組索引；不是 2,000 套不同且經過驗證的完整試卷。app2.js 的短題公式、寫作字數公式不能當作 AI Band 或正式評分。新首頁移除其入口，learning-entry.js 將舊練習入口轉到有依據的教學工作台，停用假付款開通。

## 已實作

- 原創閱讀短文、6 題與逐題原文證據；正確率、時間、錯題分類。短題不換 Band。
- 1/2/3 段限時理解（10/20/30 秒），遮文後回答主旨；錯題入筆記。
- 單字與錯題筆記，遮答案回想、1/3/7/14/30 天自評重練、匯出與裝置內紀錄。重複同題不冒充新題能力進步。
- Task 1 / Task 2 原創範例、逐段目的、文章草稿與字數；可帶實際文章至雲端 AI。
- 雲端 coaching modes：reading/writing/speaking。完整同題教學示範、學生差距、各段目的與比較、具體重練任務／成功條件。與原複習共用身份驗證、免費期限、每天3次／全期500次 ledger；沒有新金鑰、升級或自動加購。
- 10 組原創會話、合成英語整段／分句播放、麥克風錄音／回放／下載、完成清單、不熟片段入筆記。
- Speaking Part 2/3 題目、成熟示範、錄音與選用瀏覽器逐字稿辨識；AI 只評文字的內容／組織／語言，不臆測聲學流暢度或發音分數。

## 官方介面查核

2026-12-07 以 Chrome 開啟 [官方 Academic 樣題](https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test)，實際開啟其連結的 [Inspera Listening practice](https://demo-ielts.inspera.com/player/?assessmentRunId=131012334&context=exam)，按 Play、查看題號導覽與 Show notes。觀察到分部導覽、填空單字數限制、播放期間不暫停／倒帶、獨立筆記。未宣稱完成整份官方測驗或驗證自己的試卷難度等值。

官方頁面本身亦說明 practice experience 的計時／標記／筆記與正式測驗有差異。因此不得宣稱「100% 官方一致」。目前新工作台是教學短訓練；完整原創模考、題庫大量擴編與實際聲學評分仍需另行完成，不以連結或示範頁冒充已完成。

參照：[官方評分規準](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail)。

## 收款狀態

使用者指定沿用 LTU 網路數據正式藍新商店，不另外開測試商店。2026-12-07 原正式商店分頁已回到登入畫面（含驗證碼），無法核對或安全取得商店 HashKey/HashIV；不讀取密碼、不猜商店、不實際扣款。先前 test-only 草稿未部署。正式收款未開放。
