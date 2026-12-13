"use client";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getSession } from "@/lib/supabase-client";
import { studentAuth, portalFetch } from "@/lib/student-client";
import { type StudentWorkspace } from "@/lib/student-workspace";
import { type Feedback, type FeedbackReply } from "@/lib/counseling";
import SyncedCourseRecords from "./synced-course-records";
import { FeedbackList } from "./student-feedback";
type Teacher = { user_id: string; name: string; email: string; status: string };
type Binding = { student_id: string; teacher_id: string; active: boolean };
type Index = {
  role: string;
  profile: Teacher | null;
  teachers: Teacher[];
  students: { user_id: string; name: string; version: number }[];
  bindings: Binding[];
};
type Detail = {
  student: StudentWorkspace;
  version: number;
  feedback: Feedback[];
  replies: FeedbackReply[];
};
export default function CounselingPortal({ embedded = false, studentId, compact = false }: { embedded?: boolean; studentId?: string; compact?: boolean }) {
  const request = embedded ? apiFetch : portalFetch;
  const [index, setIndex] = useState<Index | null>(null),
    [detail, setDetail] = useState<Detail | null>(null),
    [selected, setSelected] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [bindStudent, setBindStudent] = useState(""),
    [bindTeacher, setBindTeacher] = useState(""),
    [target, setTarget] = useState(""),
    [quote, setQuote] = useState(""),
    [comment, setComment] = useState("");
  const [cloudTab, setCloudTab] = useState("profile");
  const actor = useRef("");
  const detailRequest = useRef(0);
  async function read() {
    const r = await request("/api/counseling");
    const d = (await r.json()) as any;
    if (!r.ok) throw Error(d.error);
    const currentId = embedded ? getSession()?.user?.id : (await studentAuth().auth.getSession()).data.session?.user.id;
    if (currentId !== d.actor_id) return d as Index;
    actor.current = d.actor_id;
    setIndex(d);
    return d as Index;
  }
  async function open(id: string) {
    const generation = ++detailRequest.current;
    const owner = actor.current;
    setDetail(null);
    setSelected(id);
    setTarget("");
    setQuote("");
    setComment("");
    const r = await request("/api/counseling/student/" + id);
    const d = (await r.json()) as any;
    if (!r.ok) throw Error(d.error);
    if (generation === detailRequest.current && owner === actor.current)
      setDetail(d);
  }
  useEffect(() => {
    let alive = true;
    if (embedded) {
      read().then(async () => { if(studentId && alive) await open(studentId); }).catch((e) => { if (alive) setError(e.message); }).finally(() => { if (alive) setLoading(false); });
      return () => { alive = false; };
    }
    const {
      data: { subscription },
    } = studentAuth().auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_IN" &&
        session &&
        actor.current &&
        actor.current !== session.user.id
      ) {
        actor.current = session.user.id;
        detailRequest.current++;
        setIndex(null);
        setDetail(null);
        setSelected("");
        setTimeout(() => {
          if (alive) read().catch((e) => setError(e.message));
        }, 0);
      }
      if (event === "SIGNED_OUT") {
        actor.current = "";
        detailRequest.current++;
        setIndex(null);
        setDetail(null);
        setSelected("");
      }
    });
    studentAuth()
      .auth.getSession()
      .then(async ({ data }) => {
        if (data.session && alive) { await read(); if (studentId && alive) await open(studentId); }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function patch(payload: unknown) {
    const r = await request("/api/counseling", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const d = (await r.json()) as any;
    if (!r.ok) throw Error(d.error);
    await read();
    setDetail(null);
    setSelected("");
  }
  if (loading) return <main>正在確認輔導權限…</main>;
  if (!index && embedded) return <section className="panel"><h2>學生雲端檔案</h2><p role="alert">{error || "請重新登入教師資料庫後重試。"}</p></section>;
  if (!index)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow">LTU COUNSELING</span>
          <h1>師生輔導與管理員指派</h1>
          <p>
            使用已驗證的LTU帳號登入。教師需先申請輔導資格，再由管理員核准與指派學生。
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action(async () => {
                const { error } = await studentAuth().auth.signInWithPassword({
                  email: email.trim(),
                  password,
                });
                if (error) throw error;
                setPassword("");
                await read();
                if (studentId) await open(studentId);
              });
            }}
          >
            <label>
              Email
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              密碼
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <Button disabled={busy}>登入輔導工作台</Button>
          </form>
          <p>
            <a href="/student">註冊／驗證帳號或返回學生端</a>
          </p>
        </section>
      </main>
    );
  const admin = index.role === "admin",
    teacher = index.role === "teacher";
  const targets = detail
    ? [
        ...detail.student.experiences.map((e) => ({
          key: "experience:" + e.id,
          kind: "experience",
          id: e.id,
          title: e.title,
          text: [e.context, e.actions, e.outcome, e.reflection].join("\n"),
        })),
        ...detail.student.writingTasks.map((t) => ({
          key: "writing:" + t.id,
          kind: "writing",
          id: t.id,
          title: t.title,
          text: t.draft,
        })),
      ]
    : [];
  const chosen = targets.find((t) => t.key === target);
  return (
    <>
      {!compact && <header className="top">
        <div className="brand">
          <b>
            LTU<span>COUNSELING</span>
          </b>
          <div>
            {admin ? "管理員師生指派" : "老師輔導工作台"}
            <small>師生共用雲端輔導 · <a href="/student/demo">Demo 範例</a></small>
          </div>
        </div>
        <div className="top-actions">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              action(async () => {
                setDetail(null);
                await read();
              })
            }
          >
            重新載入權限
          </Button>
          <a href="/">升學輔導主入口</a>
          <a href="/student">學生端</a>
          {!embedded && <Button
            variant="outline"
            onClick={() =>
              action(async () => {
                const { error } = await studentAuth().auth.signOut({
                  scope: "local",
                });
                if (error) throw error;
                setIndex(null);
                setDetail(null);
              })
            }
          >
            登出
          </Button>}
        </div>
      </header>}
      <div className="counseling-content">
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        {!admin && !teacher && (
          <section className="panel studio-fields">
            <h1>教師輔導資格</h1>
            {index.profile ? (
              <p>
                申請狀態：{index.role === "pending" ? "待管理員核准" : "未核准"}
                。核准並指派學生後才可查看學生資料。
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void action(async () => {
                    const r = await request("/api/counseling", {
                      method: "POST",
                      body: JSON.stringify({ name }),
                    });
                    const d = (await r.json()) as any;
                    if (!r.ok) throw Error(d.error);
                    await read();
                  });
                }}
              >
                <label>
                  教師姓名
                  <Input
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <Button disabled={busy}>申請教師輔導資格</Button>
              </form>
            )}
          </section>
        )}
        {admin && !compact && (
          <>
            <section className="panel">
              <h1>教師資格審核</h1>
              {index.teachers.map((t) => (
                <div className="app-section" key={t.user_id}>
                  <b>{t.name}</b>
                  <p>
                    {t.email} · {t.status}
                  </p>
                  <div className="ai-actions">
                    <Button
                      disabled={busy || t.status === "approved"}
                      onClick={() =>
                        action(() =>
                          patch({
                            action: "review",
                            teacher_id: t.user_id,
                            status: "approved",
                          }),
                        )
                      }
                    >
                      核准教師
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || t.status === "rejected"}
                      onClick={() =>
                        action(() =>
                          patch({
                            action: "review",
                            teacher_id: t.user_id,
                            status: "rejected",
                          }),
                        )
                      }
                    >
                      停用教師資格
                    </Button>
                  </div>
                </div>
              ))}
            </section>
            <section className="panel studio-fields">
              <h2>指派負責老師</h2>
              <p>學生先儲存個人雲端檔案後，才會列在這裡。教師必須已核准。</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void action(() =>
                    patch({
                      action: "bind",
                      student_id: bindStudent,
                      teacher_id: bindTeacher,
                      active: true,
                    }),
                  );
                }}
              >
                <label>
                  選擇學生
                  <select
                    required
                    value={bindStudent}
                    onChange={(e) => setBindStudent(e.target.value)}
                  >
                    <option value="">請選擇</option>
                    {(!compact ? index.students : []).map((s) => (
                      <option key={s.user_id} value={s.user_id}>
                        {s.name} · {s.user_id.slice(-8)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  選擇老師
                  <select
                    required
                    value={bindTeacher}
                    onChange={(e) => setBindTeacher(e.target.value)}
                  >
                    <option value="">請選擇</option>
                    {index.teachers
                      .filter((t) => t.status === "approved")
                      .map((t) => (
                        <option key={t.user_id} value={t.user_id}>
                          {t.name} · {t.email}
                        </option>
                      ))}
                  </select>
                </label>
                <Button disabled={busy}>確認綁定師生</Button>
              </form>
              <h3>目前指派</h3>
              {index.bindings.map((b) => (
                <div className="app-section" key={b.student_id + b.teacher_id}>
                  <p>
                    {index.students.find((s) => s.user_id === b.student_id)
                      ?.name || b.student_id.slice(-8)}{" "}
                    →{" "}
                    {index.teachers.find((t) => t.user_id === b.teacher_id)
                      ?.name || "老師"}{" "}
                    · {b.active ? "有效" : "已撤銷"}
                  </p>
                  <Button
                    variant="outline"
                    disabled={busy || !b.active}
                    onClick={() =>
                      action(() =>
                        patch({
                          action: "bind",
                          student_id: b.student_id,
                          teacher_id: b.teacher_id,
                          active: false,
                        }),
                      )
                    }
                  >
                    撤銷指派
                  </Button>
                </div>
              ))}
            </section>
          </>
        )}
        {(admin || teacher) && (
          <section className="panel">
            {!compact && <h1>{admin ? "學生雲端檔案" : "我負責的學生"}</h1>}
            {!index.students.length && (
              <p>尚無可存取學生，請管理員確認指派。</p>
            )}
            <div className="ai-actions">
              {index.students.map((s) => (
                <Button
                  key={s.user_id}
                  variant="outline"
                  disabled={busy}
                  onClick={() => action(() => open(s.user_id))}
                >
                  {s.name}
                </Button>
              ))}
            </div>
            {detail && (
              <>
                <h2>
                  {detail.student.name} · 檔案第{detail.version}版
                </h2>
                <p>
                  老師可查看與批註，學生的原稿仍由學生保存。
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => action(() => open(selected))}
                  >
                    重新載入學生內容
                  </Button>
                </p>
                <nav className="ai-actions" aria-label="學生自主申請分頁">{[["profile","學生背景"],["experiences","經歷素材"],["applications","選校申請"],["writing","文書輔導"],["feedback","師生回饋"]].map(([id,label])=><Button key={id} variant={cloudTab===id?"default":"outline"} onClick={()=>{setCloudTab(id);setTarget("");}}>{label}</Button>)}</nav>
                {cloudTab==="profile"&&<section className="app-section"><h3>學生本人填寫的背景</h3><SyncedCourseRecords accountId={detail.student.id} studentMode={!embedded}/><dl>{[["姓名",detail.student.name],["入學年度",detail.student.entryYear],["科系方向",detail.student.major],["國家",detail.student.countries.join("、")],["申請資格",detail.student.qualification],["語言成績",detail.student.ielts],["OSSD 課程",detail.student.ossdCourses],["預算",detail.student.budget]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"待學生補充"}</dd></div>)}</dl></section>}
                {cloudTab==="applications"&&<section className="app-section"><h3>學生選校與申請</h3>{!detail.student.applications.length&&<p>學生尚未新增目標學校。</p>}{detail.student.applications.map(a=><article key={a.id}><h4>{a.university||"待確認學校"} · {a.program||"待確認科系"}</h4><p>入學：{a.intake||"待確認"} · 截止日：{a.deadline||"待確認"}</p><p>{a.materials||"申請材料待逐校確認"}</p>{a.officialUrl&&/^https:\/\//.test(a.officialUrl)&&<a href={a.officialUrl} target="_blank" rel="noopener noreferrer">官方申請資料 ↗</a>}<p>關聯文書 {detail.student.writingTasks.filter(t=>t.applicationId===a.id).length} 篇</p><Button variant="outline" onClick={()=>setCloudTab("writing")}>查看學生文書</Button></article>)}</section>}
                {(cloudTab==="experiences"||cloudTab==="writing")&&!targets.some(t=>t.kind===(cloudTab==="experiences"?"experience":"writing"))&&<p>學生尚未儲存此類內容。</p>}
                {targets.filter(t=>t.kind===(cloudTab==="experiences"?"experience":cloudTab==="writing"?"writing":"none")).map((t) => (
                  <section className="app-section" key={t.key}>
                    <h3>
                      {t.kind === "experience" ? "經歷" : "文書"} ·{" "}
                      {t.title || "未命名"}
                    </h3>
                    <pre className="writing-text">{t.text || "尚無內容"}</pre>
                    {t.kind==="writing"&&<details><summary>修訂歷史版本</summary>{detail.student.writingTasks.find(w=>w.id===t.id)?.versions.map(v=><section key={v.id}><h4>第 {v.number} 版 · {v.summary}</h4><pre className="writing-text">{v.text}</pre></section>)}</details>}
                    {teacher && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setTarget(t.key);
                          setQuote("");
                          setComment("");
                        }}
                      >
                        批註此項
                      </Button>
                    )}
                  </section>
                ))}
                {teacher && chosen && (cloudTab==="writing"||cloudTab==="experiences") && (
                  <form
                    className="studio-fields"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void action(async () => {
                        const r = await request(
                          "/api/counseling/student/" + selected,
                          {
                            method: "POST",
                            body: JSON.stringify({
                              target_kind: chosen.kind,
                              target_id: chosen.id,
                              student_version: detail.version,
                              quote,
                              body: comment,
                            }),
                          },
                        );
                        const d = (await r.json()) as any;
                        if (!r.ok) throw Error(d.error);
                        await open(selected);
                      });
                    }}
                  >
                    <h3>新增批註：{chosen.title}</h3>
                    <label>
                      引用原文（選填，須與內容完全相符）
                      <Textarea
                        rows={2}
                        maxLength={1500}
                        value={quote}
                        onChange={(e) => setQuote(e.target.value)}
                      />
                    </label>
                    <label>
                      老師批註
                      <Textarea
                        required
                        rows={4}
                        maxLength={4000}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                      />
                    </label>
                    <Button disabled={busy}>送出批註</Button>
                  </form>
                )}
                {cloudTab==="feedback"&&<><h2>輔導往返紀錄</h2>
                <FeedbackList
                  feedback={detail.feedback}
                  replies={detail.replies}
                  currentVersion={detail.version}
                /></>}
              </>
            )}
          </section>
        )}
      </div>
    </>
  );
}
