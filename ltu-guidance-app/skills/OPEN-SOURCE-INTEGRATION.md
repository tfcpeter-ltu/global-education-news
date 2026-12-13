# LTU 開源升學工具整合（2026-12-05）

本次新增三個獨立開源來源，並與原有 SOP_Consultant 寫作教練共同作用；不是再架三個付費網站。

|來源|固定提交|授權|學生可實際使用的功能|
|---|---|---|---|
|JSON Resume / jsonresume.org packages/schema|e541e0b9f338110f3163f161c6a04196656ff144|MIT|英文履歷 JSON 欄位整理、驗證與下載 resume.json|
|RenderCV|1d4b87bc427e4cf61c0ef49623c971b0e2224708|MIT|轉換學術CV區段、保留論文狀態、下載符合上游schema的YAML；PDF引擎未部署，檔案可交給免費本機RenderCV排版|
|prompts.chat|7a507fe29baa092ccf620a97fbda2fbb10e840b9|提示詞CC0|五角色提示詞流程：職涯釐清、學術證據、Essay組織、英文改善、校對；已融入promptFor，而非只有外部連結|

原始授權、版本與選定檔案位於 skills/vendor 對應子目錄。沒有下載全部提示詞、沒有執行第三方腳本，沒有加入付費API或託管服務。三套專案本身都沒有被當成三個模型執行。

## 如何操作
1. 在學生工作室 AI申請工作台建立全套、PS、動機信或CV任務。
2. 選本科／授課型碩士／研究型碩士／博士／MBA／MFA，填官方題目、研究經歷、目標校系與證據。
3. 展開「逐篇字數、表達風格與研究所申請細節」，逐篇填上限，選風格。
4. 檢查完整提示詞並勾選資料分享同意，再複製到自己的ChatGPT；可以繼續修改本次任務提示詞。
5. 成果貼回，LTU逐篇實際計數。保存成果版本、建立文書草稿，最後儲存雲端，沿用現有指派老師批註流程。
6. 如需可攜履歷，展開三套開源工具區，複製履歷結構化提示詞到自己的ChatGPT，將JSON貼回，再下載JSON Resume或RenderCV YAML。JSON內容隨AI任務settings與版本保存；不會自動發送給任何外站。

## 驗證與重建
- 執行 scripts/test-open-admissions.ts，環境變數LTU_OPEN_FIXTURES指定OneDrive外暫存目錄，會寫入虛構履歷供上游schema驗證。
- 驗證用Python套件（不屬正式站相依）：jsonschema==4.26.0、PyYAML==6.0.4；安裝至OneDrive外本機暫存目錄。
- 正式站沒有新增npm套件、模型金鑰、訂閱或付款；所有AI請求仍由學生自己的ChatGPT帳號進行。
- 固定版本可追溯，但未宣稱與所有未來版本或任意第三方主題相容。
