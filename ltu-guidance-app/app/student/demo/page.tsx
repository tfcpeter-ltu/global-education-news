import graduate from "./graduate-example.json";
import examples from "./examples.json";
import "./demo.css";
export const metadata = { title: "LTU 文書輔導 Demo｜本科與研究所英文範例" };
const steps = ["填寫真實背景", "補充經歷與證據", "背景分析與選校", "修改提示詞，用自己的 ChatGPT", "英文文書回存 LTU"];
export default function StudentDemo() {
 return <><header className="top"><div className="brand"><b>LTU<span>DEMO</span></b><div>學生文書輔導範例<small>全部為虛構資料 · 無須登入即可閱讀</small></div></div><div className="top-actions"><a href="/student">學生註冊／登入</a><a href="/counseling">老師入口</a></div></header>
 <main className="demo-page"><section className="demo-intro"><span className="eyebrow">ENGLISH APPLICATION WRITING</span><h1>看看完整的文書輔導流程</h1><p><strong>真實、正確、具體的資料越完整，文書越能呈現你的思考、能力與特色。</strong>學生用自己的 ChatGPT 帳號協作，不需在 LTU 購買 AI 額度。</p><p>本頁僅保留虛構學生的教學 Demo。六篇本科英文短版各不超過100個英文單字，展示老師回饋如何轉成具體修改；正式申請請遵守各校篇幅及 AI 使用規定。</p></section>
 <p><a href="#graduate-demo">直接看研究所實測：92詞 SOP、86詞學術 CV 與老師批註 →</a></p><ol className="demo-flow" aria-label="五步文書流程圖">{steps.map((s,i)=><li key={s}><span>第 {i+1} 步</span><strong>{s}</strong>{i<4&&<small aria-hidden="true">→</small>}</li>)}</ol>
 <p className="demo-loop">老師批註 → 學生補充與修改 → 保留版本並回存 → 老師再確認 ↺</p>
 <section className="demo-intro"><h2>虛構學生背景</h2><p>OSSD 十二年級，預計2027年6月畢業，探索資訊科學。2026年3至5月參與四人閱讀習慣問卷專題，負責30份回覆的整理、標記2筆可能重複紀錄與製作3張圖表，使用 Google Sheets。</p><p>沒有足夠資料確認重複回覆，因此標記保留；30份便利樣本不能代表全校。沒有提供學校名稱、正式校系資料及實際作品附件。</p></section>
 {examples.map(d=><article className="demo-document" key={d.key}><h2>{d.key} · {d.type} <small>{d.words} words</small></h2><p className="demo-comment"><strong>老師原批註：</strong>{d.originalTeacherComment}</p><details><summary>查看修訂前的中文素材稿</summary><p>{d.before}</p></details><h3>英文修訂版</h3><pre lang="en">{d.after}</pre><aside><strong>老師修訂確認（虛構示例）</strong><p>{d.teacherConfirmation.replace("【英文修訂確認｜虛構老師實測】", "")}</p></aside></article>)}
 <section id="graduate-demo" className="demo-intro"><span className="eyebrow">GRADUATE APPLICATION · ACTUAL WORKFLOW TEST</span><h2>研究所實測：SOP 與學術 CV</h2><p><strong>{graduate.student}</strong></p><p>{graduate.background}</p><p>{graduate.target}</p><p>{graduate.verification}</p><p>已驗證：雲端檔案第 {graduate.fileVersion} 版 · 已保存 {graduate.resultVersions} 份 AI 成果版本 · 兩篇各不超過100個英文單詞。測試帳號與資料清理後，本頁只保留虛構教學範例。</p></section>{graduate.documents.map(d=><article className="demo-document" key={d.key}><h2>{d.title} <small>{d.words} words</small></h2><h3>ChatGPT 實際產出英文稿</h3><pre lang="en">{d.text}</pre><aside><strong>虛構老師批註（實測回存）</strong><p>{d.comment}</p><strong>學生回覆（實測）</strong><p>{d.reply}</p></aside></article>)}
 <section className="demo-intro"><h2>開始自己的申請</h2><p>範例不會建立學生帳號或寫入升學輔導資料庫。註冊登入後，請填自己的真實背景與經歷；雲端內容只提供本人及管理員指派的老師查看。</p><p>Portfolio 此處是英文作品說明示例，實際圖像、版面、附件與官方校系資料仍須補齊。</p><a className="student-entry-link" href="/student">前往學生工作室 →</a></section></main></>;
}
