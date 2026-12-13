# LTU IELTS AI Learning 首頁重設，2026-12-07

## 設計與價值主線

以精準的 LTU 無襯線字標與書頁幾何標記取代舊的單字母徽章。深綠、象牙、古銅、少量赭色；正文18px，示例英文21–23px，大型粗體中文標題，保留學院建築／圖書館質感。頁面不依賴大批方格功能卡：主視覺 → 可操作四科示例 → 科目編輯式列表 → 學習方法 → 官方免費體驗與教學依據 → 方案。

首頁與舊 app1/2/3 解耦，不再載入公式 Band、虛擬會員或示範付款。所有工具入口連往已存在 learning / review。價格為3500/6000/8000，一次付款規劃，正式收款仍關閉。

四科示例各有「抓卡點／看示範／練一次」，包含具體原句、說明、改寫／改述、正誤練習與回饋。全部明標預先編寫示例，不呼叫API、不假裝即時分析、不計成學生成績。Listening 可選瀏覽器合成語音。真正個人化分析仍須到工作台主動送出材料；每日限額與免費期限不變。

## 參考網站實際發現

- [Andrew's IELTS Studio](https://www.aisielts.com/)：課程、教學方式、學生反饋、學習資源分開呈現。參考其清楚解釋教學價值，不複製師資或學生成績／見證。
- [Duolingo English Test](https://englishtest.duolingo.com/applicants)：以精簡價值主張與免費體驗入口降低開始門檻。主頁為客戶端渲染，本次使用可讀取的搜尋索引與[官方練習說明](https://blog.englishtest.duolingo.com/duolingo-english-test-sample-test/)核對，未宣稱取得即時頁面完整截圖或像素比較。DET不是IELTS，不將其規則或認證背書移植到LTU。
- [IELTS Training Online](https://ieltstrainingonline.com/)：清楚區分科目、答案、逐字稿、示範。參考資訊分類，不複製其試卷、音檔、樣文或提分宣稱。
- [British Council 台灣頁面](https://www.britishcouncil.org.tw/exam/ielts/dates-fees-locations)的免費體驗導向[註冊入口](https://cdielts.gelielts.com/)，要求姓名、Email、國家與條款同意；未代使用者註冊。[英協台灣英文說明](https://www.britishcouncil.org.tw/en/exam/ielts/prepare/ielts-computer-familiarisation-test)列出聽讀寫、Academic/GT、約2.5小時題目及免費聽讀結果。與報名後的Premium資源分開，本站頁面不冒充官方。

## AI 視覺素材

使用內建 imagegen，未使用網站API金鑰或CLI產圖。保留原始PNG於 `public/ielts-ai-test/images/ai-learning-master-v1.png`（本機專案素材），網頁引用 `images/ai-learning-v1.webp`（1536×1024，376,776 bytes）。概念插圖不是校園實拍，無任何大學背書。

最終生成提示：

> Create a premium editorial illustration for LTU IELTS AI Learning website, a sophisticated adult academic learning brand inspired by British collegiate libraries. Landscape 3:2 composition. A sculptural open ivory book at the centre, its curved pages transforming into elegant Oxford/Cambridge-inspired stone arches and a reading room, with four subtle fine-line pathways radiating into annotated manuscript pages, phonetic sound-wave ribbons, reading lines and vocabulary index cards. Show the intelligent process of ideas being examined and connected. A small warm brass light glows at the intersection of pathways. Deep oxford forest green background #102f2b with refined warm ivory, antique brass and muted rust accents. Tactile cut-paper sculpture mixed with precise architectural engraving and soft cinematic studio lighting. Adult, restrained, cultured, exceptionally polished art direction, dimensional depth, exquisite real paper grain. One coherent artwork, generous negative space near edges for cropping, central composition, no frame. Not cartoon, not childish, not generic SaaS gradients, no robots, no brains, no neon, no shields, no university crests or logos, absolutely no text or lettering. This is an original conceptual illustration, not a photograph and no university affiliation.

程式檢查：`node scripts/test-ielts-academy.mjs` 驗證四科各三階段、互動答案、鍵盤tab導覽、合成語音呼叫、價格、零API示例與服務揭露。已實際進行桌面與手機瀏覽器檢查，見下方紀錄。

實際視覺檢查補充：使用者已交回瀏覽器。Chrome 核對首屏並修正圖片 height 屬性造成的額外留白；內建瀏覽器核對375px內容寬度（390px含捲軸），scrollWidth=clientWidth，正文18px；實際切換Reading示例、完成NOT GIVEN重練並顯示正確回饋。兩個瀏覽器的暫時viewport override均已復原。

英文品質：新增獨立 ielts-overrides.json，不改寫既有新聞翻譯檔，首頁全部中文文字節點／metadata有人工撰寫英文對應；互動示例使用academy-en.js明確英文資料，12個科目／階段組合均檢查無中文殘留，英文原句不交給自動翻譯改寫。
