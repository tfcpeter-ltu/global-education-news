"use client";
import { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  ExperiencesPanel,
  WritingPanel,
  ApplicationWritingSummary,
} from "../writing-panels";
import {
  validateWriting,
  type Experience,
  type WritingTask,
} from "@/lib/writing";
import AiApplicationPanel from "../ai-application-panel";
import { validateAiSessions, type AiSession } from "@/lib/ai-application";
const STORAGE = "ltu-writing-preview-v1";
function example() {
  return {
    id: "DEMO-STUDENT",
    name: "示範學生",
    major: "資訊科學／商業分析",
    countries: ["加拿大", "英國"],
    entryYear: "2027",
    aiSessions: [] as AiSession[],
    applications: [
      { id: "DEMO-A", university: "示範大學 A", program: "資訊科學" },
      { id: "DEMO-B", university: "示範大學 B", program: "商業分析" },
    ],
    experiences: [
      {
        id: "DEMO-E",
        title: "從校園問卷學習資料分析",
        category: "課程／專題" as const,
        start: "2026-03",
        end: "2026-05",
        role: "問卷設計與資料整理",
        context: "想了解同學如何安排課後學習時間。",
        actions: "重新整理容易誤解的題目，記錄無效回覆，與組員討論樣本限制。",
        outcome: "完成小組報告；我負責問卷及整理，圖表由另一位同學製作。",
        reflection: "原以為資料越多越好，後來發現抽樣方式與提問品質更重要。",
        connection: "想進一步學習統計與資料科學。",
        evidence: "虛構示例，無真實學生或附件。",
        verification: "已訪談確認" as const,
        internalOnly: true,
        followup: "",
      },
    ] as Experience[],
    writingTasks: [] as WritingTask[],
  };
}
export default function WritingPreview() {
  const [student, setStudent] = useState(example),
    [tab, setTab] = useState("ai"),
    [filter, setFilter] = useState("all"),
    [loaded, setLoaded] = useState(false),
    [dirty, setDirty] = useState(false);
  const [schoolName, setSchoolName] = useState("");
  const [schoolProgram, setSchoolProgram] = useState("");
  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE);
      if (s) {
        const saved = JSON.parse(s);
        if (
          saved?.id === "DEMO-STUDENT" &&
          Array.isArray(saved.applications) &&
          saved.applications.every(
            (a: { id: string }) => a && typeof a.id === "string",
          ) &&
          !validateWriting(saved) &&
          !validateAiSessions(saved)
        )
          setStudent(saved);
      }
    } catch {
      /* A broken demo cache does not affect real records. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);
  return (
    <>
      <Toaster richColors />
      <div className="writing-preview-banner">
        <span>
          操作預覽 · 全部為虛構示例 · 僅儲存於本瀏覽器，不連線正式學生資料庫
        </span>
        <button
          onClick={() => {
            try {
              localStorage.removeItem(STORAGE);
            } catch {
              toast.error("無法清除瀏覽器儲存。");
              return;
            }
            setStudent(example());
            setDirty(false);
            toast.success("已重設示範資料");
          }}
        >
          重設示範
        </button>
      </div>
      <header className="top">
        <div className="brand">
          <b>
            LTU<span>OSSD</span>
          </b>
          <div>
            AI 大學申請助手<small>STUDENT APPLICATION STUDIO</small>
          </div>
        </div>
        <div className="top-actions">
          <span aria-live="polite">
            {dirty ? "尚未儲存" : "已儲存示範資料"}
          </span>
          <Button
            disabled={!loaded}
            onClick={() => {
              try {
                localStorage.setItem(STORAGE, JSON.stringify(student));
                setDirty(false);
                toast.success("已儲存示範資料，可重新整理驗證。");
              } catch {
                toast.error("瀏覽器儲存失敗，請保留目前內容。");
              }
            }}
          >
            儲存示範資料
          </Button>
        </div>
      </header>
      <main>
        <div className="student-banner">
          <div className="avatar">示</div>
          <div>
            <h1>示範學生</h1>
            <p>虛構高中 · 預計2027年入學 · 探索資訊與商管方向</p>
          </div>
        </div>
        <nav className="writing-preview-tabs" aria-label="學生檔案分頁">
          {[
            ["ai", "AI 申請工作台"],
            ["applications", "選校與申請"],
            ["experiences", "經歷素材"],
            ["writing", "文書輔導"],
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
        {tab === "ai" ? (
          <AiApplicationPanel
            saveLabel="儲存示範資料"
            student={student}
            applicationFilter={filter}
            onFilterChange={setFilter}
            onChange={(rows) => {
              setStudent({ ...student, aiSessions: rows });
              setDirty(true);
            }}
            onWriting={(rows) => {
              setStudent({ ...student, writingTasks: rows });
              setDirty(true);
            }}
            onOpenWriting={() => setTab("writing")}
          />
        ) : tab === "experiences" ? (
          <ExperiencesPanel
            student={student}
            onChange={(rows) => {
              setStudent({ ...student, experiences: rows });
              setDirty(true);
            }}
          />
        ) : tab === "writing" ? (
          <WritingPanel
            student={student}
            applicationFilter={filter}
            onFilterChange={setFilter}
            onChange={(rows) => {
              setStudent({ ...student, writingTasks: rows });
              setDirty(true);
            }}
          />
        ) : (
          <section className="panel">
            <h2>選校與申請</h2>
            <p className="muted">
              每所學校有各自的文書清單，切換後不會混入另一所學校的任務。
            </p>
            <form
              className="studio-fields"
              onSubmit={(e) => {
                e.preventDefault();
                if (!schoolName.trim() || !schoolProgram.trim()) return;
                if (student.applications.length >= 30) {
                  toast.error("預覽最多30個候選申請");
                  return;
                }
                setStudent({
                  ...student,
                  applications: [
                    ...student.applications,
                    {
                      id: crypto.randomUUID(),
                      university: schoolName.trim(),
                      program: schoolProgram.trim(),
                    },
                  ],
                });
                setDirty(true);
                setSchoolName("");
                setSchoolProgram("");
                toast.success("已加入待核對候選學校，請儲存示範資料。");
              }}
            >
              <div className="studio-field-row">
                <label>
                  候選學校名稱
                  <input
                    required
                    maxLength={200}
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="例如：University of Waterloo"
                  />
                </label>
                <label>
                  科系名稱
                  <input
                    required
                    maxLength={200}
                    value={schoolProgram}
                    onChange={(e) => setSchoolProgram(e.target.value)}
                    placeholder="例如：Computer Science（待查證）"
                  />
                </label>
              </div>
              <Button type="submit">新增待核對候選學校</Button>
              <p className="muted">
                新增僅記錄候選，入學要求、題目與政策仍須核對官方來源。
              </p>
            </form>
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
        )}
      </main>
    </>
  );
}
