export default function StudentEntryBanner() {
  return <section className="student-entry-banner" aria-labelledby="student-entry-title">
    <div><span className="eyebrow">學生自主申請入口</span><h2 id="student-entry-title">讓學生自己填寫資料，完成大學申請文書</h2><p>學生可自行填寫背景與經歷，使用自己的 ChatGPT 帳號協助製作英文 Personal Statement、Resume／CV 與 Portfolio 作品說明，再將成果回存 LTU，由管理員指派的老師查看及批註。</p></div>
    <a href="/student/demo">先看 Demo：五步流程與六篇英文文書 →</a>
    <a className="student-entry-link" href="https://students.ossdtw.com/student" target="_blank" rel="noopener noreferrer"><strong>開啟學生填寫網站 ↗</strong><span>https://students.ossdtw.com/student</span></a>
  </section>;
}
