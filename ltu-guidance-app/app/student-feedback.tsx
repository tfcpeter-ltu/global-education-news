"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { portalFetch } from "@/lib/student-client";
import { type Feedback, type FeedbackReply } from "@/lib/counseling";
import { formatWritingTime } from "@/lib/writing-display";
export function FeedbackList({
  feedback,
  replies,
  onReply,
  currentVersion,
}: {
  feedback: Feedback[];
  replies: FeedbackReply[];
  onReply?: (id: string, body: string) => Promise<void>;
  currentVersion?: number;
}) {
  const [texts, setTexts] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  return (
    <div>
      {!feedback.length && <p>目前沒有批註。</p>}
      {feedback.map((f) => (
        <article className="app-section feedback-card" key={f.id}>
          <h3>
            {f.target_kind === "experience" ? "經歷" : "文書"} ·{" "}
            {f.target_title}
          </h3>
          <p className="muted">
            {f.teacher_name} · {formatWritingTime(f.created_at)} · 檔案第
            {f.student_version}版
          </p>
          {currentVersion && currentVersion !== f.student_version ? (
            <p className="notice">學生檔案已更新，這則批註保留當時版本。</p>
          ) : null}
          {f.quote && <blockquote>{f.quote}</blockquote>}
          <p className="writing-text">{f.body}</p>
          <details>
            <summary>查看批註當時的內容</summary>
            <pre className="writing-text">{f.target_snapshot}</pre>
          </details>
          {replies
            .filter((r) => r.feedback_id === f.id)
            .map((r) => (
              <div className="feedback-reply" key={r.id}>
                <b>學生回覆 · {formatWritingTime(r.created_at)}</b>
                <p className="writing-text">{r.body}</p>
              </div>
            ))}
          {onReply && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(f.id);
                setError("");
                try {
                  await onReply(f.id, texts[f.id] || "");
                  setTexts({ ...texts, [f.id]: "" });
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy("");
                }
              }}
            >
              <label>
                回覆這則批註
                <Textarea
                  required
                  rows={3}
                  maxLength={4000}
                  value={texts[f.id] || ""}
                  onChange={(e) =>
                    setTexts({ ...texts, [f.id]: e.target.value })
                  }
                />
              </label>
              <Button disabled={!!busy}>
                {busy === f.id ? "送出中…" : "送出學生回覆"}
              </Button>
            </form>
          )}
        </article>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export default function StudentFeedback() {
  const [data, setData] = useState<{
      feedback: Feedback[];
      replies: FeedbackReply[];
      bindings: { teacher_id: string }[];
      teachers: { user_id: string; name: string; status: string }[];
    } | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setError("");
    try {
      const r = await portalFetch("/api/student/feedback");
      const d = (await r.json()) as any;
      if (!r.ok) throw Error(d.error);
      setData(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <section className="panel">
      <div className="section-head">
        <h1>老師批註與我的回覆</h1>
        <Button variant="outline" disabled={busy} onClick={load}>
          重新載入回饋
        </Button>
      </div>
      <p>
        批註與回覆直接保存到雲端，不會覆寫你的原稿。修改文書後，仍請儲存學生檔案。
      </p>
      {data && (
        <>
          <p>
            負責老師：
            {data.bindings
              .map(
                (b) =>
                  data.teachers.find(
                    (t) =>
                      t.user_id === b.teacher_id && t.status === "approved",
                  )?.name,
              )
              .filter(Boolean)
              .join("、") || "尚未指派"}
          </p>
          <FeedbackList
            feedback={data.feedback}
            replies={data.replies}
            onReply={async (id, body) => {
              const r = await portalFetch("/api/student/feedback", {
                method: "POST",
                body: JSON.stringify({ feedback_id: id, body }),
              });
              const d = (await r.json()) as any;
              if (!r.ok) throw Error(d.error);
              await load();
            }}
          />
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
