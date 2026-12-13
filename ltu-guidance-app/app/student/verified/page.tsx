"use client";
import { useEffect, useRef, useState } from "react";
import { studentVerificationClient } from "@/lib/student-client";
import { parseSignupCallback, studentVerificationSignal } from "@/lib/student-verification";

export default function StudentVerifiedPage() {
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const callback = parseSignupCallback(window.location.hash);
    // Remove credentials before rendering a result or loading another page.
    window.history.replaceState(null, "", "/student/verified");
    if (callback.error || !callback.credentials) {
      setError(callback.error || "驗證連結不完整，請重新登入。");
      return;
    }
    const auth = studentVerificationClient().auth;
    void (async () => {
      try {
        const session = await auth.setSession(callback.credentials);
        if (session.error) throw session.error;
        const { data, error } = await auth.getUser();
        if (error || !data.user?.email_confirmed_at) throw Error("尚未確認 Email 驗證成功，請使用最新驗證信或重新登入。");
        const signedOut = await auth.signOut({ scope: "local" });
        if (signedOut.error) throw signedOut.error;
        // A UI notification only; permissions always require real password login.
        try { window.localStorage.setItem(studentVerificationSignal, String(Date.now())); } catch { /* Other tabs may need manual navigation. */ }
        window.location.replace("/student?verified=1");
      } catch {
        await auth.signOut({ scope: "local" }).catch(() => {});
        setError("驗證連結已使用、過期或暫時無法確認。若已驗證，請直接登入；否則回到 Email 驗證頁重寄最新驗證信。");
      }
    })();
  }, []);
  return <main className="auth-page"><section className="auth-card">
    <span className="eyebrow">LTU STUDENT</span>
    <h1>{error ? "請重新確認驗證信" : "正在確認 Email 驗證"}</h1>
    <p role={error ? "alert" : "status"}>{error || "驗證完成後會自動回到學生／員工登入，請使用註冊的 Email 與密碼登入。"}</p>
    <a href="/student">回到學生／員工登入</a>
  </section></main>;
}
