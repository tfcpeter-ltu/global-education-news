"use client";
import { FormEvent, useEffect, useState, useRef } from "react";
import {
  restoreSession,
  getSession,
  signIn,
  signOut,
  registerTeacher,
  verifyEmail,
  apiFetch,
  setSession,
} from "@/lib/supabase-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CounselingPortal from "./counseling-portal";
import TeacherReview from "./teacher-review";
import {studentAuth} from "@/lib/student-client";
import { useRouter } from "next/navigation";
export default function AuthGate({ children, requestedStudentId }: { children: React.ReactNode; requestedStudentId?: string }) {
  const [ready, setReady] = useState(false),
    [checking, setChecking] = useState(true),
    [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [school, setSchool] = useState(""),
    [subjects, setSubjects] = useState(""),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [access, setAccess] = useState<any>(null),
    [review, setReview] = useState(false);
  const activeActor=useRef("");
  const router = useRouter();
  const [teacherIntent, setTeacherIntent] = useState(false);
  const studentDestination = ready && !teacherIntent && !access?.approved && !access?.profile && !access?.admin && !access?.cloudOnly;
  useEffect(() => { if (studentDestination) router.replace("/student"); }, [studentDestination, router]);
  async function check() {
    const expectedActor=getSession()?.user.id;
    const r = await apiFetch("/api/teachers");
    const d: any = await r.json();
    if(getSession()?.user.id!==expectedActor)return;
    if (!r.ok) {
      if (r.status === 401) {
        await setSession(null);
        setReady(false);
        return;
      }
      throw Error(d.error);
    }
    if (!d.approved) {
      const cloud = await apiFetch("/api/counseling");
      const role = (await cloud.json()) as { role?: string };
      if(getSession()?.user.id!==expectedActor)return;
      if (!cloud.ok) throw Error("暫時無法確認帳號權限，請稍後再試。");
      if (["teacher", "admin"].includes(role.role || "")) { setAccess({ ...d, cloudOnly: true }); setReady(true); return; }
    }
    setAccess(d);
    setReady(true);
  }
  useEffect(() => {
    let alive=true;
    setTeacherIntent(new URLSearchParams(window.location.search).get("apply") === "teacher");
    const {data:{subscription}}=studentAuth().auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"){activeActor.current="";setReady(false);setAccess(null);setReview(false);}
      if(event==="SIGNED_IN"&&session){
        const previous=activeActor.current;activeActor.current=session.user.id;
        if(previous&&previous!==session.user.id){setReady(false);setAccess(null);setReview(false);setChecking(true);
        setTimeout(()=>{if(alive)check().catch(e=>setError(e.message)).finally(()=>setChecking(false));},0);
        }
      }
    });
    restoreSession().then(session=>{activeActor.current=session?.user.id||"";return session?check():undefined;})
      .catch((e)=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setChecking(false);});
    return()=>{alive=false;subscription.unsubscribe();};
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "register") {
        setTeacherIntent(true);
        if (password.length < 8) throw Error("密碼至少需要 8 個字元");
        const d: any = await registerTeacher(email.trim(), password, {
          name: name.trim(),
          school: school.trim(),
          subjects: subjects.trim(),
        });
        setPassword("");
        if (d.access_token) {
          await check();
        } else {
          setMode("verify");
          setNotice(
            "若您已用此 Email 註冊或完成驗證，請直接點上方「教師／管理員登入」，使用原密碼登入，不必再次註冊或等待新驗證碼。首次註冊且尚未驗證者，請檢查信箱及垃圾郵件；收到驗證信後開啟連結，或輸入信中的驗證碼。此畫面不代表已寄出新信。登入後請提交教師申請，經管理員核准才可使用工作台。",
          );
        }
      } else if (mode === "verify") {
        await verifyEmail(email.trim(), code.trim());
        await check();
      } else {
        await signIn(email.trim(), password);
        setPassword("");
        await check();
      }
    } catch (x: any) {
      setError(x.message || "操作失敗");
    } finally {
      setBusy(false);
    }
  }
  if (checking)
    return (
      <main className="auth-page">
        <section className="auth-card">正在確認登入狀態…</section>
      </main>
    );
  if (studentDestination) return <main className="auth-page"><section className="auth-card"><p role="status">正在開啟你的學生申請工作室…</p><a href="/student">前往學生申請工作室</a></section></main>;
  if (ready && access?.cloudOnly) return <><header className="teacher-toolbar"><strong>LTU 升學輔導資料庫 · 學生雲端檔案與批註</strong><Button variant="outline" onClick={signOut}>登出</Button></header><main><p>僅列出管理員指派給你的學生。點選姓名開啟同一份學生雲端檔案；未授予既有全體學生資料的權限。</p><CounselingPortal embedded studentId={requestedStudentId}/></main></>;
  if (ready && !access?.profile && !access?.admin)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>申請教師資格</h1>
          <p><a href="/student">回學生申請工作室</a></p>
          <p>您已登入。請填寫任教資料，提交後由管理員審核。</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const r = await apiFetch("/api/teachers", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name, school, subjects }),
                });
                const d: any = await r.json();
                if (!r.ok) throw Error(d.error);
                await check();
              } catch (e: any) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              姓名
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={100}
              />
            </label>
            <label>
              任教學校／單位
              <Input
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                required
                maxLength={150}
              />
            </label>
            <label>
              任教科目／輔導職務
              <Input
                value={subjects}
                onChange={(e) => setSubjects(e.target.value)}
                required
                maxLength={200}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <Button type="submit" disabled={busy}>
              提交老師註冊申請
            </Button>
            <Button type="button" variant="outline" onClick={signOut}>
              登出
            </Button>
          </form>
        </section>
      </main>
    );
  if (ready && !access?.approved)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>
            {access?.profile?.status === "rejected"
              ? "教師申請未核准"
              : "教師申請待審核"}
          </h1>
          <p>
            {access?.profile?.name || "此帳號"}：
            {access?.profile?.status === "rejected"
              ? "請聯絡 LTU 管理員確認申請。"
              : "管理員核准後，您即可使用升學輔導工作台。"}
          </p>
          {error && <p role="alert">{error}</p>}
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await check();
              } catch (e: any) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            重新確認審核狀態
          </Button>
          <Button variant="outline" onClick={signOut}>
            登出
          </Button>
        </section>
      </main>
    );
  if (!ready)
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="eyebrow">LTU EDUCATION · COUNSELLING</div>
          <h1>LTU OSSD 升學輔導資料庫</h1>
          <p>
            <a href="/student?mode=register" className="ai-open-chatgpt">
              首次使用的學生：建立帳號 →
            </a>{" · "}<a href="/student/demo">學生申請操作範例</a>
          </p>
          <div className="auth-modes">
            <Button
              variant={mode === "login" ? "default" : "outline"}
              onClick={() => {
                setMode("login");
                setError("");
                setNotice("");
              }}
            >
              帳號登入
            </Button>
            <Button
              variant={mode === "register" ? "default" : "outline"}
              onClick={() => {
                setMode("register");
                setError("");
                setNotice("");
              }}
            >
              老師註冊
            </Button>
          </div>
          <p>
            {mode === "register"
              ? "填寫教師資料提出申請，經管理員核准後開通。若此 Email 已註冊過，請先登入再提交教師申請。"
              : mode === "verify"
                ? "已註冊請登入；首次註冊請完成 Email 驗證"
                : "學生、教師與管理員皆使用原有 Email 登入，系統依帳號開啟對應功能。"}
          </p>
          <form onSubmit={submit}>
            {mode === "register" && (
              <>
                <label>
                  姓名
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={100}
                  />
                </label>
                <label>
                  任教學校／單位
                  <Input
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    required
                    maxLength={150}
                  />
                </label>
                <label>
                  任教科目／輔導職務
                  <Input
                    value={subjects}
                    onChange={(e) => setSubjects(e.target.value)}
                    required
                    maxLength={200}
                  />
                </label>
              </>
            )}
            <label>
              Email
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </label>
            {mode === "verify" ? (
              <label>
                驗證碼
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  autoComplete="one-time-code"
                />
              </label>
            ) : (
              <label>
                密碼
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === "register" ? 8 : undefined}
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                />
              </label>
            )}
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="notice" role="status">
                {notice}
              </p>
            )}
            <Button type="submit" disabled={busy}>
              {busy
                ? "處理中…"
                : mode === "register"
                  ? "提交老師註冊申請"
                  : mode === "verify"
                    ? "驗證 Email"
                    : "登入升學輔導系統"}
            </Button>
          </form>
        </section>
      </main>
    );
  return (
    <>
      <div className="auth-toolbar">
        <strong>升學輔導工作台</strong>
        {access?.admin && (
          <Button variant="outline" onClick={() => setReview(!review)}>
            {review ? "返回學生名單" : "教師名單與資格審核"}
          </Button>
        )}
        <Button variant="outline" onClick={signOut}>
          登出
        </Button>
      </div>
      {review ? (
        <main className="teacher-review">
          <TeacherReview />
        </main>
      ) : (
        children
      )}
    </>
  );
}
