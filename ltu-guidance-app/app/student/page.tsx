"use client";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import SyncedCourseRecords from "../synced-course-records";
import StudentJourney from "../student-journey";
import StudentFeedback from "../student-feedback";
import AiApplicationPanel from "../ai-application-panel";
import { ExperiencesPanel, ApplicationWritingSummary } from "../writing-panels";
import { studentAuth, studentFetch, portalFetch, studentVerificationRedirect } from "@/lib/student-client";
import { studentVerificationSignal } from "@/lib/student-verification";
import { type StudentWorkspace } from "@/lib/student-workspace";
import { formatWritingTime } from "@/lib/writing-display";
export default function StudentPortal() {
  const [checking, setChecking] = useState(true),
    [logged, setLogged] = useState(false),
    [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [student, setStudent] = useState<StudentWorkspace | null>(null),
    [version, setVersion] = useState(0),
    [savedAt, setSavedAt] = useState<string | null>(null),
    [dirty, setDirty] = useState(false),
    [tab, setTab] = useState("profile"),
    [filter, setFilter] = useState("all"),
    [school, setSchool] = useState(""),
    [program, setProgram] = useState("");
  const [accountRole, setAccountRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  useEffect(() => { setShowPassword(false); setShowConfirm(false); }, [mode]);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get("verified") === "1") {
      setMode("login");
      setNotice("Email 驗證已完成，請輸入帳號與密碼登入。");
      window.history.replaceState(null, "", "/student");
    } else if (query.get("mode") === "register") {
      setMode("register");
    }
  }, []);
  useEffect(() => {
    const verified = (event: StorageEvent) => {
      if (event.key === studentVerificationSignal && event.newValue && mode === "verify") {
        setMode("login"); setError("");
        setPassword(""); setConfirm("");
        setNotice("Email 驗證已完成，請輸入帳號與密碼登入。");
      }
    };
    window.addEventListener("storage", verified);
    return () => window.removeEventListener("storage", verified);
  }, [mode]);
  const generation = useRef(0);
  const identity = useRef<string | null>(null);
  async function load() {
    const roleResponse = await portalFetch("/api/counseling");
    if (!roleResponse.ok) throw Error("無法確認帳號權限，請重新登入後重試。");
    const access = (await roleResponse.json()) as { actor_id: string; role: string };
    const activeSession = (await studentAuth().auth.getSession()).data.session;
    if (activeSession?.user.id !== access.actor_id) return;
    setAccountRole(access.role);
    const res = await studentFetch();
    const data = (await res.json()) as {
      student: StudentWorkspace;
      version: number;
      savedAt: string | null;
      error?: string;
    };
    if (!res.ok) throw Error(data.error);
    const current = await studentAuth().auth.getSession();
    if (current.data.session?.user.id !== data.student.id) return;
    identity.current = data.student.id;
    setStudent(data.student);
    setVersion(data.version);
    setSavedAt(data.savedAt);
    setDirty(false);
    setLogged(true);
  }
  useEffect(() => {
    let alive = true;
    const {
      data: { subscription },
    } = studentAuth().auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        identity.current = null;
        setStudent(null);
        setAccountRole("student");
        setLogged(false);
        setDirty(false);
        setFilter("all");
      } else if (event === "SIGNED_IN" && session) {
        const previous = identity.current;
        identity.current = session.user.id;
        if (previous && previous !== session.user.id) {
          setStudent(null);
          setDirty(false);
          setFilter("all");
          setTab("profile");
          setLogged(true);
          setTimeout(() => {
            if (alive) load().catch((e) => setError(e.message));
          }, 0);
        }
      }
    });
    studentAuth()
      .auth.getSession()
      .then(async ({ data }) => {
        if (data.session && alive) {
          setLogged(true);
          await load();
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  function edit(next: StudentWorkspace) {
    setStudent(next);
    setDirty(true);
    generation.current++;
  }
  async function save() {
    if (!student) return;
    setBusy(true);
    setError("");
    const current = generation.current;
    try {
      const r = await studentFetch({
        method: "PUT",
        body: JSON.stringify({ student, version }),
      });
      const d = (await r.json()) as {
        version: number;
        savedAt: string;
        error?: string;
      };
      if (!r.ok) throw Error(d.error);
      if (identity.current !== student.id) return;
      setVersion(d.version);
      setSavedAt(d.savedAt);
      if (current === generation.current) setDirty(false);
      toast.success("已保存到你的LTU雲端檔案");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (dirty && !window.confirm("尚有未儲存資料，確定登出？")) return;
    const { error } = await studentAuth().auth.signOut({ scope: "local" });
    if (error) {
      setError("登出失敗，請重試。");
      return;
    }
    setStudent(null);
    setLogged(false);
    setDirty(false);
    setPassword("");
    setVersion(0);
    setFilter("all");
    setTab("profile");
    setNotice("已登出");
    setError("");
  }
  async function resendVerification() {
    if (!email.trim()) { setError("請先填寫註冊時的 Email"); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const { error } = await studentAuth().auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: studentVerificationRedirect } });
      if (error) throw error;
      setNotice("已受理重寄要求。未驗證帳號請查看最新驗證信及垃圾郵件；已驗證的 LTU 帳號請直接登入，不需要重新註冊。請勿連續重寄，以最新一封信為準。");
    } catch (e) { setError((e as Error).message || "重寄失敗，請稍後重試"); }
    finally { setBusy(false); }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const auth = studentAuth().auth;
      if (mode === "register") {
        if (password !== confirm) throw Error("兩次密碼不一致");
        const { data, error } = await auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: studentVerificationRedirect,
            data: { name: name.trim(), requested_role: "guidance_student" },
          },
        });
        if (error) throw error;
        setPassword("");
        setConfirm("");
        if (data.session) {
          await load();
        } else {
          setMode("verify");
          setNotice(
            "請到信箱點選驗證信中的按鈕。驗證完成後會自動回到學生／員工登入，請輸入註冊的 Email 與密碼。若曾在 LTU 系統完成驗證，請直接登入，不必等新信。",
          );
        }
      } else {
        const { error } = await auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setPassword("");
        await load();
      }
    } catch (e) {
      setError((e as Error).message || "操作失敗，請重試");
    } finally {
      setBusy(false);
    }
  }
  if (checking)
    return (
      <main className="auth-page">
        <section className="auth-card">正在確認學生登入…</section>
      </main>
    );
  if (!logged)
    return (
      <>
        <Toaster richColors />
        <main className="auth-page">
          <section className="auth-card">
            <span className="eyebrow">LTU STUDENT</span>
            <h1>學生升學申請工作室</h1>
            <p>學生整理經歷、選校與文書；已核准員工可沿用原有 LTU Email 與密碼登入，再自行切換學生工作室或老師工作台，不必重新註冊。</p>
            <div className="ai-actions">
              <Button
                variant={mode === "login" ? "default" : "outline"}
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
              >
                學生／員工登入
              </Button>
              <Button
                variant={mode === "register" ? "default" : "outline"}
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
              >
                學生註冊
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setMode("verify");
                  setError("");
                }}
              >
                Email驗證
              </Button>
            </div>
            <form onSubmit={submit}>
              {mode === "register" && (
                <label>
                  顯示姓名
                  <Input
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </label>
              )}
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
              {mode !== "verify" && (
                <>
                  <label>
                    <span>密碼</span>
                    <span className="student-password-field">
                    <Input
                      id="student-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={mode === "register" ? 12 : undefined}
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="button" className="student-password-toggle" aria-label={showPassword ? "遮蔽密碼" : "顯示密碼"} aria-controls="student-password" aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>
                      {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                    </button>
                    </span>
                  </label>
                  {mode === "register" && (
                    <label>
                      <span>確認密碼</span>
                      <span className="student-password-field">
                      <Input
                        id="student-confirm-password"
                        type={showConfirm ? "text" : "password"}
                        required
                        minLength={12}
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                      />
                      <button type="button" className="student-password-toggle" aria-label={showConfirm ? "遮蔽確認密碼" : "顯示確認密碼"} aria-controls="student-confirm-password" aria-pressed={showConfirm} onClick={() => setShowConfirm(v => !v)}>
                        {showConfirm ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                      </button>
                      </span>
                    </label>
                  )}
                </>
              )}
              {mode === "register" && (
                <p>
                  密碼至少12字元。首次註冊需完成 Email 驗證。曾在 LTU 系統註冊並驗證的 Email，請直接用原密碼登入，不必重新註冊。學生註冊不會取得教師權限或認領既有學生檔案。
                </p>
              )}
              {mode === "verify" && (
                <div className="student-verification-help">
                  <p>請查看收件匣及垃圾郵件，點選最新驗證信中的按鈕即可。這裡不需要輸入驗證碼或貼連結。驗證完成後，請用帳號密碼登入。</p>
                  <Button type="button" variant="outline" disabled={busy} onClick={resendVerification}>重寄 Email 驗證信</Button>
                </div>
              )}
              {error && (
                <p role="alert" className="notice">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="notice">
                  {notice}
                </p>
              )}
              {mode === "verify" ? <Button type="button" onClick={() => { setMode("login"); setNotice("請使用已完成 Email 驗證的帳號與原密碼登入。"); setError(""); }}>已完成驗證，前往登入</Button> : <Button disabled={busy}>
                {busy
                  ? "處理中…"
                  : mode === "register"
                    ? "建立學生帳號"
                    : "登入學生工作室"}
              </Button>}
            </form>
            <p className="muted">
              個人雲端檔案 · AI使用自己的ChatGPT · <a href="/">統一登入</a> · <a href="/student/demo">查看 Demo 範例</a>
            </p>
          </section>
        </main>
      </>
    );
  if (!student)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>個人雲端檔案尚未載入</h1>
          <p role="alert">{error || "請重新載入雲端資料"}</p>
          <Button onClick={() => load().catch((e) => setError(e.message))}>
            重新載入
          </Button>
          {["teacher", "admin"].includes(accountRole) ? <a href="/">老師／管理員工作台</a> : <a href="/?apply=teacher">申請教師資格</a>}
          <Button variant="outline" onClick={logout}>
            登出
          </Button>
        </section>
      </main>
    );
  const update = (p: Partial<StudentWorkspace>) => edit({ ...student, ...p });
  return (
    <>
      <Toaster richColors />
      <div className="writing-preview-banner">
        學生升學工作室 · 與升學輔導資料庫共用個人雲端檔案 ·
        學生自行編輯，管理員指派的老師可查看及批註
      </div>
      {(accountRole === "teacher" || accountRole === "admin") && (
        <section className="notice" aria-label="師生入口切換">
          <strong>你目前以{accountRole === "admin" ? "管理員" : "教師"}帳號查看學生工作室。</strong>
          <p>這裡只顯示此登入帳號本人的檔案，不會開啟任何受輔導學生的資料。學生請用自己的帳號登入。</p>
          <p><a href="/">前往老師／管理員工作台 →</a> · <a href="/student/demo">查看學生操作 Demo →</a></p>
        </section>
      )}
      <header className="top">
        <div className="brand">
          <b>
            LTU<span>STUDENT</span>
          </b>
          <div>
            {student.name}
            <small>學生升學申請工作室</small>
          </div>
        </div>
        <div className="top-actions">
          <span role="status">
            {dirty
              ? "尚未儲存"
              : savedAt
                ? "已保存 · " + formatWritingTime(savedAt)
                : "尚未建立雲端紀錄"}
          </span>
          <Button disabled={busy || !dirty} onClick={save}>
            {busy ? "儲存中…" : "儲存到LTU雲端"}
          </Button>
          <Button variant="outline" onClick={logout}>
            登出
          </Button>
        </div>
      </header>
      <main>
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <StudentJourney tab={tab} onSelect={setTab} />
        <nav className="writing-preview-tabs" aria-label="學生工作室分頁">
          {[
            ["profile", "我的檔案"],
            ["experiences", "經歷素材"],
            ["applications", "選校與申請"],
            ["ai", "AI申請工作台"],
            ["writing", "我的文書"],
            ["feedback", "輔導回饋"],
          ].map(([key, label]) => (
            <Button
              key={key}
              variant="outline"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {label}
            </Button>
          ))}
        </nav>
        {tab === "feedback" ? (
          <StudentFeedback />
        ) : tab === "profile" ? (
          <section className="panel studio-fields">
            <h1>我的升學檔案</h1><SyncedCourseRecords studentMode/>
            <p>請填寫正確、完整的學歷、成績與申請方向；不確定的資訊先標示待確認。再補充具體經歷，讓 AI 與老師理解你的優勢。修改後請儲存到雲端。</p>
            {(
              [
                ["name", "顯示姓名"],
                ["major", "科系方向"],
                ["entryYear", "預計入學年度"],
                ["qualification", "學歷／課程體系"],
                ["ielts", "語言成績"],
                ["budget", "預算及幣別"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <Input
                  maxLength={
                    key === "name" ? 100 : key === "entryYear" ? 20 : 200
                  }
                  value={student[key]}
                  onChange={(e) => update({ [key]: e.target.value })}
                />
              </label>
            ))}
            <label>
              目標國家（逗號分隔）
              <Input
                maxLength={600}
                value={student.countries.join(",")}
                onChange={(e) =>
                  update({
                    countries: e.target.value
                      .split(/[,，]/)
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 10),
                  })
                }
              />
            </label>
            <label>
              OSSD課程與成績
              <Textarea
                rows={5}
                maxLength={5000}
                value={student.ossdCourses}
                onChange={(e) => update({ ossdCourses: e.target.value })}
              />
            </label>
          </section>
        ) : tab === "experiences" ? (
          <>
            <p className="notice">
              這是你自己的經歷素材；核實狀態統一為學生陳述，教師追問及核對不在學生端操作。
            </p>
            <ExperiencesPanel
              student={student}
              onChange={(rows) =>
                update({
                  experiences: rows.map((e) => ({
                    ...e,
                    verification: "學生陳述",
                    followup: "",
                  })),
                })
              }
            />
          </>
        ) : tab === "applications" ? (
          <section className="panel studio-fields">
            <h1>選校與申請</h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (student.applications.length >= 30) {
                  toast.error("最多30個候選申請");
                  return;
                }
                update({
                  applications: [
                    ...student.applications,
                    {
                      id: crypto.randomUUID(),
                      university: school.trim(),
                      program: program.trim(),
                    },
                  ],
                });
                setSchool("");
                setProgram("");
              }}
            >
              <label>
                候選學校名稱
                <Input
                  required
                  maxLength={200}
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                />
              </label>
              <label>
                科系名稱
                <Input
                  required
                  maxLength={200}
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                />
              </label>
              <Button>新增待核對候選學校</Button>
            </form>
            <p>候選不代表符合錄取條件。請核對校方年度、要求及AI使用規定。</p>
            {student.applications.map((a) => (
              <section className="app-section" key={a.id}>
                <h3>
                  {a.university} · {a.program}
                </h3>
                <ApplicationWritingSummary
                  student={student}
                  applicationId={a.id}
                  onAI={() => {
                    setFilter(a.id);
                    setTab("ai");
                  }}
                  onOpen={() => {
                    setFilter(a.id);
                    setTab("writing");
                  }}
                />
              </section>
            ))}
          </section>
        ) : tab === "ai" ? (
          <AiApplicationPanel
            saveLabel="儲存到LTU雲端"
            student={student}
            applicationFilter={filter}
            onFilterChange={setFilter}
            onChange={(rows) => update({ aiSessions: rows })}
            onWriting={(rows) => update({ writingTasks: rows })}
            onOpenWriting={() => setTab("writing")}
          />
        ) : (
          <section className="panel">
            <h1>我的文書草稿</h1>
            <p>
              從AI工作台貼回並建立草稿後，可在這裡繼續修訂。此處不會核准或送出申請。
            </p>
            {!student.writingTasks.length && (
              <p>尚無文書，請先到AI申請工作台。</p>
            )}
            {student.writingTasks
              .filter((t) => filter === "all" || t.applicationId === filter)
              .map((t) => (
                <section className="app-section" key={t.id}>
                  <h2>{t.title}</h2>
                  <p>
                    {student.applications.find((a) => a.id === t.applicationId)
                      ?.university || "通用文書"}{" "}
                    · {t.requirement.limit || "待確認"} {t.requirement.unit}
                  </p>
                  <label>
                    文書正文
                    <Textarea
                      rows={10}
                      maxLength={16000}
                      value={t.draft}
                      onChange={(e) =>
                        update({
                          writingTasks: student.writingTasks.map((x) =>
                            x.id === t.id ? { ...x, draft: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </label>
                  <p>{Array.from(t.draft).length} 字元</p>
                </section>
              ))}
            <Button variant="outline" onClick={() => setFilter("all")}>
              顯示全部文書
            </Button>
          </section>
        )}
      </main>
    </>
  );
}
