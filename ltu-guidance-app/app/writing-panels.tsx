"use client";
import { useState } from "react";
import { formatWritingTime, writingTextFile } from "@/lib/writing-display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, BookOpen, FileText, CheckCircle2, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  categories,
  writingStages,
  newExperience,
  newTask,
  currentVersion,
  matchesVersion,
  readyErrors,
  approved,
  taskStatus,
  wordCount,
  checkLabels,
  type Experience,
  type WritingTask,
} from "@/lib/writing";

type Student = {
  id: string;
  name: string;
  applications: { id: string; university?: string; program?: string }[];
  experiences?: Experience[];
  writingTasks?: WritingTask[];
};
function Field({
  label,
  value,
  onChange,
  large = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  large?: boolean;
  type?: string;
}) {
  return (
    <label className={"field " + (large ? "wide" : "")}>
      <span>{label}</span>
      {large ? (
        <Textarea
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          type={type}
          value={value}
          onInput={(e) => onChange(e.currentTarget.value)}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select
        className="writing-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
function download(name: string, body: string) {
  const file = writingTextFile(name, body);
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.hidden = true;
  document.body.appendChild(a);
  try {
    a.click();
    toast.success("已送出文字檔下載請求，請查看瀏覽器下載狀態。");
  } finally {
    a.remove();
    // Give the browser time to consume the Blob, including on mobile devices.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

export function ExperiencesPanel({
  student,
  onChange,
}: {
  student: Student;
  onChange: (rows: Experience[]) => void;
}) {
  const rows = student.experiences || [];
  const [activeId, setActiveId] = useState("");
  const active = rows.find((r) => r.id === activeId) || rows[0];
  function patch(key: keyof Experience, value: string | boolean) {
    if (active)
      onChange(
        rows.map((r) => (r.id === active.id ? { ...r, [key]: value } : r)),
      );
  }
  return (
    <div className="writing-module">
      <section className="panel writing-intro">
        <div>
          <div className="eyebrow">EXPERIENCE LIBRARY</div>
          <h2>從真實經歷，找到自己的故事。</h2>
          <p>
            課堂、小組作業、自主學習和家庭責任，都可以成為素材。先寫三項，再和老師聊深一點。
          </p>
        </div>
        <Button
          onClick={() => {
            const e = newExperience();
            onChange([...rows, e]);
            setActiveId(e.id);
          }}
        >
          <Plus size={17} />
          新增經歷
        </Button>
      </section>
      <div className="writing-metrics">
        <span>
          <b>{rows.length}</b> 項經歷
        </span>
        <span>
          <b>
            {
              rows.filter((e) =>
                ["已訪談確認", "附件已核對"].includes(e.verification),
              ).length
            }
          </b>{" "}
          項已核對
        </span>
        <span>
          <b>
            {
              rows.filter(
                (e) => e.followup.trim() || e.verification === "待釐清",
              ).length
            }
          </b>{" "}
          項待追問
        </span>
      </div>
      {!active ? (
        <section className="panel empty">
          <BookOpen size={36} />
          <h3>從一件你做過的事開始</h3>
          <p>不必有獎項。記錄你的行動、遇到的困難，以及後來改變的想法。</p>
        </section>
      ) : (
        <div className="writing-layout">
          <aside className="panel writing-list" aria-label="經歷清單">
            {rows.map((e, i) => (
              <button
                key={e.id}
                className={e.id === active.id ? "selected" : ""}
                aria-pressed={e.id === active.id}
                onClick={() => setActiveId(e.id)}
              >
                <small>
                  {e.category} · {e.verification}
                </small>
                <b>{e.title || `未命名經歷 ${i + 1}`}</b>
                <span>{e.role || "補上你擔任的角色"}</span>
              </button>
            ))}
          </aside>
          <section className="panel">
            <div className="section-head">
              <h2>經歷素材卡</h2>
              <span className="badge">{active.verification}</span>
            </div>
            <div className="form-grid">
              <Field
                label="經歷名稱"
                value={active.title}
                onChange={(v) => patch("title", v)}
              />
              <Choice
                label="經歷類型"
                value={active.category}
                options={categories}
                onChange={(v) => patch("category", v)}
              />
              <Field
                label="我的角色"
                value={active.role}
                onChange={(v) => patch("role", v)}
              />
              <Field
                label="開始年月"
                type="month"
                value={active.start}
                onChange={(v) => patch("start", v)}
              />
              <Field
                label="結束年月（持續中可留白）"
                type="month"
                value={active.end}
                onChange={(v) => patch("end", v)}
              />
              <Choice
                label="核對情形"
                value={active.verification}
                options={["學生陳述", "已訪談確認", "附件已核對", "待釐清"]}
                onChange={(v) => patch("verification", v)}
              />
              {(
                [
                  ["context", "當時想解決什麼問題？"],
                  ["actions", "我本人做了什麼？與團隊分開說明"],
                  ["outcome", "結果與回饋（不確定數字請標註）"],
                  ["reflection", "想法有何改變？下次會怎麼做？"],
                  ["connection", "這與想探索的學科有何關係？"],
                  ["evidence", "核對資料：檔名、受控連結或老師觀察"],
                  ["followup", "老師追問與待補資料"],
                ] as const
              ).map(([k, label]) => (
                <Field
                  key={k}
                  label={label}
                  value={active[k]}
                  onChange={(v) => patch(k, v)}
                  large
                />
              ))}
              <label className="writing-check wide">
                <input
                  type="checkbox"
                  checked={active.internalOnly}
                  onChange={(e) => patch("internalOnly", e.target.checked)}
                />
                僅供 LTU 內部輔導；送往外部工具前須另行確認
              </label>
            </div>
            <p className="muted">
              欄位修改後，請按頁面上方「儲存紀錄」。證據欄目前保存文字與連結，不上傳檔案。
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export function ApplicationWritingSummary({
  student,
  applicationId,
  onOpen,
  onAI,
}: {
  student: Student;
  applicationId: string;
  onOpen: () => void;
  onAI?: () => void;
}) {
  const tasks = (student.writingTasks || []).filter(
    (t) => t.applicationId === applicationId,
  );
  return (
    <div className="writing-app-summary">
      <div>
        <Link2 size={19} />
        <div>
          <b>此申請的文書輔導</b>
          <p>
            {tasks.length
              ? `${tasks.length} 份文書 · ${tasks.filter(approved).length} 份可定稿 · ${tasks.filter((t) => t.submission).length} 份已記錄提交`
              : "尚未建立文書，先核對這所學校需要哪些文件。"}
          </p>
        </div>
      </div>
      <div className="ai-actions">
        {onAI && <Button onClick={onAI}>AI協助此校申請</Button>}
        <Button variant="outline" onClick={onOpen}>
          管理此校文書
        </Button>
      </div>
    </div>
  );
}

export function WritingPanel({
  student,
  onChange,
  applicationFilter,
  onFilterChange,
}: {
  student: Student;
  onChange: (rows: WritingTask[]) => void;
  applicationFilter: string;
  onFilterChange: (v: string) => void;
}) {
  const rows = student.writingTasks || [],
    materials = student.experiences || [];
  const [activeId, setActiveId] = useState(""),
    [reviewer, setReviewer] = useState(""),
    [author, setAuthor] = useState(""),
    [checks, setChecks] = useState<string[]>([]),
    [confirmMethod, setConfirmMethod] = useState(""),
    [submitDate, setSubmitDate] = useState(""),
    [receipt, setReceipt] = useState("");
  const visible = rows.filter(
    (t) => applicationFilter === "all" || t.applicationId === applicationFilter,
  );
  const active = visible.find((t) => t.id === activeId) || visible[0];
  const version = active && currentVersion(active);
  function replace(t: WritingTask) {
    onChange(rows.map((r) => (r.id === t.id ? t : r)));
  }
  function patch(p: Partial<WritingTask>) {
    if (!active) return;
    if (active.submission) {
      toast.error("已記錄提交的文書已鎖定，請另建補件文書保留原送件版本。");
      return;
    }
    replace({ ...active, ...p });
  }
  function snapshot() {
    if (!active || !active.draft.trim() || !author.trim()) {
      toast.error("請先填寫正文與版本作者。");
      return;
    }
    if (active.versions.length >= 50) {
      toast.error("已達50版上限，請另建任務。");
      return;
    }
    const v = {
      id: crypto.randomUUID(),
      applicationId: active.applicationId,
      documentType: active.type,
      number: active.versions.length + 1,
      text: active.draft,
      createdAt: new Date().toISOString(),
      author: author.trim(),
      summary: "保存目前稿件",
      requirement: structuredClone(active.requirement),
      materialSnapshots: structuredClone(
        materials.filter((e) => active.materialIds.includes(e.id)),
      ),
    };
    patch({ versions: [...active.versions, v], studentConfirmation: null });
    setChecks([]);
    toast.success("版本已加入，請儲存學生紀錄。");
  }
  function review() {
    if (!active || !version) return;
    const errors = readyErrors(active);
    if (
      errors.length ||
      !reviewer.trim() ||
      !checkLabels.every((c) => checks.includes(c))
    ) {
      toast.error(
        "請完成：" +
          [
            ...errors,
            ...(!reviewer.trim() ? ["審閱老師姓名"] : []),
            ...(!checkLabels.every((c) => checks.includes(c))
              ? ["六項審核"]
              : []),
          ].join("、"),
      );
      return;
    }
    patch({
      stage: "待審核",
      reviews: [
        ...active.reviews,
        {
          versionId: version.id,
          reviewer: reviewer.trim(),
          at: new Date().toISOString(),
          checks: [...checks],
        },
      ],
    });
    toast.success("已記錄本版老師審閱，請儲存紀錄。");
  }
  return (
    <div className="writing-module">
      <section className="panel writing-intro">
        <div>
          <div className="eyebrow">APPLICATION WRITING</div>
          <h2>每一篇文書，都有自己的下一步。</h2>
          <p>
            從經歷素材到定稿，記清楚題目、負責人和版本。文書完成與實際送件分別追蹤。
          </p>
        </div>
        <Button
          onClick={() => {
            const t = newTask(
              applicationFilter === "all" ? "" : applicationFilter,
            );
            onChange([...rows, t]);
            setActiveId(t.id);
            setChecks([]);
          }}
        >
          <Plus size={17} />
          新增文書
        </Button>
      </section>
      <div className="writing-toolbar">
        <label>
          申請篩選{" "}
          <select
            className="writing-select"
            value={applicationFilter}
            onChange={(e) => {
              onFilterChange(e.target.value);
              setChecks([]);
            }}
          >
            <option value="all">全部文書</option>
            <option value="">通用文書</option>
            {student.applications.map((a) => (
              <option value={a.id} key={a.id}>
                {a.university || "未命名選校"} · {a.program}
              </option>
            ))}
          </select>
        </label>
        <span className="muted">
          {visible.length} 份文書 · 修改後請儲存紀錄
        </span>
      </div>
      {!active ? (
        <section className="panel empty">
          <FileText size={36} />
          <h3>先確認題目，再開始寫作</h3>
          <p>新增一份文書，連結申請與已核對的經歷素材。</p>
        </section>
      ) : (
        <div className="writing-layout">
          <aside className="panel writing-list" aria-label="文書清單">
            {visible.map((t) => (
              <button
                key={t.id}
                className={active.id === t.id ? "selected" : ""}
                aria-pressed={active.id === t.id}
                onClick={() => {
                  setActiveId(t.id);
                  setChecks([]);
                }}
              >
                <small>
                  {t.type} · {taskStatus(t)}
                </small>
                <b>{t.title || "未命名文書"}</b>
                <span>
                  {student.applications.find((a) => a.id === t.applicationId)
                    ?.university || "通用文書"}{" "}
                  · {t.owner || "待指派"}
                </span>
              </button>
            ))}
          </aside>
          <div>
            <section className="panel">
              <div className="section-head">
                <h2>{active.title || "文書設定"}</h2>
                <span className="badge">{taskStatus(active)}</span>
              </div>
              {active.submission && (
                <p className="notice">
                  已記錄提交，內容與需求已鎖定。補件請新增文書，以保留實際送件版本。
                </p>
              )}
              <fieldset disabled={!!active.submission}>
                <div className="form-grid">
                  <Field
                    label="文書名稱"
                    value={active.title}
                    onChange={(v) => patch({ title: v })}
                  />
                  <Choice
                    label="文書類型"
                    value={active.type}
                    options={[
                      "個人陳述",
                      "命題文書",
                      "簡歷 CV",
                      "推薦人素材",
                      "作品說明",
                      "動機信",
                      "學習歷程",
                    ]}
                    onChange={(v) => patch({ type: v as WritingTask["type"] })}
                  />
                  <Field
                    label="負責老師"
                    value={active.owner}
                    onChange={(v) => patch({ owner: v })}
                  />
                  <label className="field">
                    <span>關聯選校申請</span>
                    <select
                      className="writing-select"
                      value={active.applicationId}
                      onChange={(e) => patch({ applicationId: e.target.value })}
                    >
                      <option value="">通用文書（未綁定）</option>
                      {student.applications.map((a) => (
                        <option value={a.id} key={a.id}>
                          {a.university || "未命名選校"} · {a.program}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Choice
                    label="輔導階段"
                    value={active.stage}
                    options={writingStages}
                    onChange={(v) =>
                      patch({ stage: v as WritingTask["stage"] })
                    }
                  />
                  <Field
                    label="官方題目原文／文件要求"
                    value={active.requirement.prompt}
                    onChange={(v) =>
                      patch({
                        requirement: { ...active.requirement, prompt: v },
                      })
                    }
                    large
                  />
                  <Field
                    label="官方來源網址（HTTPS）"
                    type="url"
                    value={active.requirement.source}
                    onChange={(v) =>
                      patch({
                        requirement: { ...active.requirement, source: v },
                      })
                    }
                  />
                  <Field
                    label="題目核對日期"
                    type="date"
                    value={active.requirement.checkedAt}
                    onChange={(v) =>
                      patch({
                        requirement: { ...active.requirement, checkedAt: v },
                      })
                    }
                  />
                  <Choice
                    label="篇幅計算"
                    value={active.requirement.unit}
                    options={["單詞", "字元", "不限"]}
                    onChange={(v) =>
                      patch({
                        requirement: {
                          ...active.requirement,
                          unit: v as "單詞" | "字元" | "不限",
                        },
                      })
                    }
                  />
                  <Field
                    label="篇幅上限（0代表待確認）"
                    type="number"
                    value={String(active.requirement.limit)}
                    onChange={(v) =>
                      patch({
                        requirement: {
                          ...active.requirement,
                          limit: Math.max(0, Math.min(50000, Number(v) || 0)),
                        },
                      })
                    }
                  />
                  <Field
                    label="校方截止日期與時間"
                    type="datetime-local"
                    value={active.requirement.deadline}
                    onChange={(v) =>
                      patch({
                        requirement: { ...active.requirement, deadline: v },
                      })
                    }
                  />
                  <Field
                    label="截止時區（如 America/Toronto）"
                    value={active.requirement.zone}
                    onChange={(v) =>
                      patch({ requirement: { ...active.requirement, zone: v } })
                    }
                  />
                  <Field
                    label="該校工具使用規定、來源與核對說明"
                    value={active.requirement.policy}
                    onChange={(v) =>
                      patch({
                        requirement: { ...active.requirement, policy: v },
                      })
                    }
                    large
                  />
                </div>
                <h3>引用經歷素材</h3>
                <p className="muted">
                  來源仍待核對時請先訪談。另存版本會保留引用素材快照；此操作不傳送到外部工具。
                </p>
                <div className="writing-materials">
                  {materials.length ? (
                    materials.map((e) => (
                      <label className="writing-check" key={e.id}>
                        <input
                          type="checkbox"
                          checked={active.materialIds.includes(e.id)}
                          onChange={(v) =>
                            patch({
                              materialIds: v.target.checked
                                ? [...active.materialIds, e.id]
                                : active.materialIds.filter(
                                    (id) => id !== e.id,
                                  ),
                            })
                          }
                        />
                        <span>
                          <b>{e.title || "未命名經歷"}</b>
                          <small>
                            {e.verification}
                            {e.internalOnly ? " · 僅供內部" : ""}
                          </small>
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className="muted">尚無經歷，請先到「經歷素材」新增。</p>
                  )}
                </div>
                <div className="form-grid">
                  <Field
                    label="大綱：每段論點與素材對應"
                    value={active.outline}
                    onChange={(v) => patch({ outline: v })}
                    large
                  />
                  <Field
                    label="文書正文（由學生與老師共同修訂）"
                    value={active.draft}
                    onChange={(v) => patch({ draft: v })}
                    large
                  />
                </div>
                <p className="muted">
                  目前 {wordCount(active.draft, active.requirement.unit)}{" "}
                  {active.requirement.unit === "不限"
                    ? "單詞"
                    : active.requirement.unit}
                  ；單詞以空白分隔計算，送出前仍須核對校方平台。
                </p>
                <div className="writing-actions">
                  <Field label="版本作者" value={author} onChange={setAuthor} />
                  <Button onClick={snapshot}>另存目前版本</Button>
                </div>
              </fieldset>
            </section>
            <section className="panel">
              <h2>版本與審閱</h2>
              <p className="muted">
                老師代為記錄學生確認方式，不等同學生線上簽署。正文、需求或引用項目改變後，必須另存並重新確認。
              </p>
              {version ? (
                <>
                  <div className="writing-version">
                    <CheckCircle2 size={19} />
                    <b>v{version.number}</b>
                    <span>
                      {version.author} · {formatWritingTime(version.createdAt)}
                    </span>
                    <span className="badge">
                      {matchesVersion(active)
                        ? "與目前稿件一致"
                        : "目前有未存版本的修改"}
                    </span>
                  </div>
                  <fieldset disabled={!!active.submission}>
                    <div className="form-grid">
                      <Field
                        label="審閱老師／紀錄人"
                        value={reviewer}
                        onChange={setReviewer}
                      />
                      <Field
                        label="學生確認方式（如視訊逐段確認）"
                        value={confirmMethod}
                        onChange={setConfirmMethod}
                      />
                    </div>
                    <div className="writing-checks">
                      {checkLabels.map((c) => (
                        <label className="writing-check" key={c}>
                          <input
                            type="checkbox"
                            checked={checks.includes(c)}
                            onChange={(e) =>
                              setChecks(
                                e.target.checked
                                  ? [...checks, c]
                                  : checks.filter((x) => x !== c),
                              )
                            }
                          />
                          {c}
                        </label>
                      ))}
                    </div>
                    <div className="writing-actions">
                      <Button variant="outline" onClick={review}>
                        記錄老師審閱
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (
                            !reviewer.trim() ||
                            !confirmMethod.trim() ||
                            !matchesVersion(active)
                          ) {
                            toast.error(
                              "請填紀錄人、學生確認方式，並先另存目前版本。",
                            );
                            return;
                          }
                          patch({
                            studentConfirmation: {
                              versionId: version.id,
                              at: new Date().toISOString(),
                              recordedBy: reviewer.trim(),
                              method: confirmMethod.trim(),
                            },
                          });
                          toast.success("已記錄學生確認，請儲存紀錄。");
                        }}
                      >
                        記錄學生已確認本版
                      </Button>
                    </div>
                  </fieldset>
                  <p className="muted">
                    老師審閱：
                    {active.reviews
                      .filter((r) => r.versionId === version.id)
                      .map((r) => r.reviewer)
                      .join("、") || "尚未記錄"}
                    　學生確認：
                    {active.studentConfirmation?.versionId === version.id
                      ? active.studentConfirmation.method
                      : "尚未記錄"}
                  </p>
                  <details className="app-section">
                    <summary>歷史版本（{active.versions.length}）</summary>
                    {[...active.versions].reverse().map((v) => (
                      <details key={v.id} className="app-section">
                        <summary>
                          v{v.number} · {v.author} ·{" "}
                          {formatWritingTime(v.createdAt)}
                        </summary>
                        <pre className="writing-text">{v.text}</pre>
                        <p className="muted">
                          素材快照：
                          {v.materialSnapshots.map((e) => e.title).join("、") ||
                            "無"}
                          ；題目：{v.requirement.prompt}
                        </p>
                        <Button
                          variant="outline"
                          onClick={() =>
                            download(
                              `${student.id}_${active.id}_v${v.number}.txt`,
                              v.text,
                            )
                          }
                        >
                          下載本版文字
                        </Button>
                      </details>
                    ))}
                  </details>
                </>
              ) : (
                <p className="muted">
                  填寫正文後，先另存版本，再記錄審閱與學生確認。
                </p>
              )}
            </section>
            <section className="panel">
              <h2>定稿與提交紀錄</h2>
              {active.submission ? (
                <p>
                  已記錄提交 · 版本{" "}
                  {
                    active.versions.find(
                      (v) => v.id === active.submission?.versionId,
                    )?.number
                  }{" "}
                  · {active.submission.at}
                  <br />
                  {active.submission.by} · 憑證：{active.submission.receipt}
                </p>
              ) : (
                <>
                  <p className="muted">
                    {approved(active)
                      ? "本版已完成雙重確認，可下載定稿；送件後再記錄提交憑證。"
                      : "完成老師審閱與學生確認後，才可下載定稿及記錄提交。"}
                  </p>
                  <Button
                    disabled={!approved(active)}
                    onClick={() =>
                      version &&
                      download(
                        `${student.id}_${active.applicationId || "通用"}_${active.type}_v${version.number}.txt`,
                        version.text,
                      )
                    }
                  >
                    下載定稿文字
                  </Button>
                  <div className="form-grid">
                    <Field
                      label="實際提交日期與時間"
                      type="datetime-local"
                      value={submitDate}
                      onChange={setSubmitDate}
                    />
                    <Field
                      label="提交憑證位置或編號（勿填密碼）"
                      value={receipt}
                      onChange={setReceipt}
                    />
                  </div>
                  <Button
                    variant="outline"
                    disabled={!approved(active) || !active.applicationId}
                    onClick={() => {
                      if (
                        !version ||
                        !reviewer.trim() ||
                        !submitDate ||
                        !receipt.trim()
                      ) {
                        toast.error("請填紀錄人、提交時間及憑證位置。");
                        return;
                      }
                      patch({
                        submission: {
                          versionId: version.id,
                          at: submitDate,
                          by: reviewer.trim(),
                          receipt: receipt.trim(),
                        },
                      });
                      toast.success("已加入提交紀錄，請儲存學生紀錄。");
                    }}
                  >
                    記錄已提交
                  </Button>
                  {!active.applicationId && (
                    <p className="muted">
                      通用文書需先關聯一筆申請，才能記錄提交。
                    </p>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
