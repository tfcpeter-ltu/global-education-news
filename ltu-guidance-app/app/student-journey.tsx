"use client";
import { ArrowRight, ArrowDown, MessageSquare, RotateCcw } from "lucide-react";
const steps = [
  { tab: "profile", title: "填寫真實背景", text: "學歷、成績、語言、興趣與目標；核對日期與數字。" },
  { tab: "experiences", title: "補充具體經歷", text: "活動、專題、作品、角色、行動、成果與反思；有證據更清楚。" },
  { tab: "applications", title: "背景分析與選校", text: "在 AI 工作台分析背景，再記錄目標學校、科系及官方要求。" },
  { tab: "ai", title: "確認需求與提示詞", text: "選擇文書、補足資訊、修改提示詞，用自己的 ChatGPT 帳號協作。" },
  { tab: "writing", title: "產出文書並回存", text: "將 ChatGPT 成果貼回 LTU，匯入我的文書，核對後儲存到雲端。" },
];
export default function StudentJourney({ tab, onSelect }: { tab: string; onSelect: (tab: string) => void }) {
  return <section className="student-journey" aria-labelledby="journey-title">
    <div className="journey-intro"><div><span className="eyebrow">YOUR APPLICATION JOURNEY</span><h1 id="journey-title">從認識自己，到完成申請文書</h1><p><strong>真實、正確、具體的輸入，是好文書的起點。</strong>提供越完整且相關的背景、個人行動與成果，AI 和老師就越能協助你寫出完整、有吸引力、屬於你的申請內容。</p><p className="journey-documents">Personal Statement 個人陳述 · Resume／CV 履歷 · Portfolio 作品集內容</p><p className="muted">不用一次填完。缺少的資料可逐步補充；不確定就註明待確認，別用虛構成就填空。作品集仍需搭配自己的真實作品與學校要求。</p></div></div>
    <ol className="journey-flow" aria-label="五步文書申請流程圖">{steps.map((step, i) => <li key={step.tab}>
      <button type="button" className={tab === step.tab ? "journey-step active" : "journey-step"} aria-current={tab === step.tab ? "step" : undefined} onClick={() => onSelect(step.tab)}><span className="journey-number">第 {i+1} 步</span><strong>{step.title}</strong><span>{step.text}</span><small>前往此步驟 →</small></button>
      {i < 4 && <ArrowRight className="journey-arrow" aria-hidden="true"/>}
    </li>)}</ol>
    <div className="journey-after"><ArrowDown aria-hidden="true"/><span>產出後，接上師生輔導</span></div>
    <div className="journey-feedback"><button type="button" onClick={() => onSelect("feedback")}><MessageSquare aria-hidden="true"/><span><strong>老師查看與批註</strong><small>管理員指派負責老師，針對經歷和文書提出建議。</small></span></button><ArrowRight aria-hidden="true"/><button type="button" onClick={() => onSelect("feedback")}><span><strong>學生查看回饋並回覆</strong><small>釐清問題，補充更多正確資訊與真實事例。</small></span></button><ArrowRight aria-hidden="true"/><button type="button" onClick={() => onSelect("writing")}><RotateCcw aria-hidden="true"/><span><strong>修改 → 回存 → 再確認</strong><small>回到第 2、4、5 步補充與修訂，保留批註當時版本。</small></span></button></div>
    <p className="journey-save">每次修改請按「儲存到 LTU 雲端」。老師從升學輔導資料庫的「學生雲端檔案與批註」查看同一份已儲存資料。</p>
  </section>;
}
