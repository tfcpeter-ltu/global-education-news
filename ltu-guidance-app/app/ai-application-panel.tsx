"use client";
import OpenAdmissionsTools from './open-admissions-tools';
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles,
  Copy,
  ExternalLink,
  ArrowDownToLine,
  History,
} from "lucide-react";
import { toast } from "sonner";
import {
  aiRecipes,
  newAiSession,
  aiContext,
  promptFor,
  resultDrafts,
  resultLengthReport,
  CHATGPT_URL,
  type AiSession,
  type AiStudent,
  type RecipeId,
} from "@/lib/ai-application";
import ApplicationWizard, {
  WritingFields,
  initialSettings,
} from "./application-wizard";
import { type WritingSettings } from "@/lib/ai-application";
import {taskBlueprint} from "@/lib/admissions-protocol";
import { coachingStages } from "@/lib/admissions-coaching";
import { formatWritingTime } from "@/lib/writing-display";

export default function AiApplicationPanel({
  student,
  onChange,
  onWriting,
  onOpenWriting,
  applicationFilter,
  onFilterChange,
  saveLabel = "儲存紀錄",
}: {
  student: AiStudent;
  onChange: (sessions: AiSession[]) => void;
  onWriting: (tasks: NonNullable<AiStudent["writingTasks"]>) => void;
  onOpenWriting: () => void;
  applicationFilter: string;
  onFilterChange: (v: string) => void;
  saveLabel?: string;
}) {
  const sessions = student.aiSessions || [];
  const [wizard, setWizard] = useState(!(student.aiSessions || []).length);
  const [selection, setSelection] = useState("");
  const resultEditor = useRef<HTMLTextAreaElement>(null);
  const [undo, setUndo] = useState<string | null>(null);
  const [redo, setRedo] = useState<string | null>(null);
  const [rewrite, setRewrite] = useState("");
  const [activeId, setActiveId] = useState("");
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [copied, setCopied] = useState(false);
  const appId = applicationFilter === "all" ? "" : applicationFilter;
  const visible = sessions.filter((s) => s.applicationId === appId);
  const active = visible.find((s) => s.id === activeId) || visible.at(-1);
  const recipe = aiRecipes.find((r) => r.id === active?.recipe);
  function choose(kind: RecipeId, settings?: WritingSettings) {
    const old = visible.find((s) => s.recipe === kind);
    if (old) {
      setActiveId(old.id);
      if (settings)
        onChange(
          sessions.map((s) => (s.id === old.id ? { ...s, settings } : s)),
        );
    } else {
      if (sessions.length >= 40) {
        toast.error("已達40個AI任務上限。");
        return;
      }
      const next = newAiSession(kind, student, appId);
      if (["suite", "ps", "cv", "rl", "essay", "motivation", "learning", "portfolio"].includes(kind))
        next.settings = { ...initialSettings, major: student.major || "" };
      onChange([...sessions, { ...next, ...(settings ? { settings } : {}) }]);
      setActiveId(next.id);
    }
    setWizard(false);
    setUndo(null);
    setRedo(null);
    setSelection("");
    setConsent(false);
    setCopied(false);
    setSelectedMaterials([]);
  }
  function patch(p: Partial<AiSession>) {
    if (active) {
      onChange(sessions.map((s) => (s.id === active.id ? { ...s, ...p } : s)));
      setCopied(false);
    }
  }
  async function copy() {
    if (!active || !consent) {
      toast.error("請先檢查完整提示詞並確認願意提供給自己的ChatGPT。");
      return false;
    }
    try {
      await navigator.clipboard.writeText(promptFor(active));
      setCopied(true);
      toast.success("完整提示詞已複製，請在自己的ChatGPT貼上。LTU尚未執行AI。");
      return true;
    } catch {
      toast.error("無法自動複製，請在下方完整提示詞中全選複製。");
      return false;
    }
  }
  function saveResult() {
    if (!active?.result.trim()) {
      toast.error("請先貼回ChatGPT成果。");
      return;
    }
    if (active.revisions.length >= 10) {
      toast.error("此任務已有10次回存，請先整理成果。");
      return;
    }
    patch({
      revisions: [
        ...active.revisions,
        {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          coachingStage: active.coachingStage,
          instructions: active.instructions,
          settings: active.settings,
          context: active.context,
          result: active.result,
        },
      ],
    });
    toast.success("成果版本已加入；請按頁面上方儲存，完成回存。");
  }
  function importDrafts() {
    if (!active) return;
    try {
      const drafts = resultDrafts(active);
      if (!drafts.length) {
        toast.error(
          active.recipe === "suite"
            ? "尚未找到全套文書區塊，請按提示詞要求的標記貼回；原始成果仍會保留。"
            : "背景分析與選校成果保留在此任務，確認後再新增申請。",
        );
        return;
      }
      if ((student.writingTasks?.length || 0) + drafts.length > 100) {
        toast.error("文書任務數量已達上限。");
        return;
      }
      onWriting([...(student.writingTasks || []), ...drafts]);
      toast.success(`已新增${drafts.length}份待核對草稿，請儲存學生紀錄。`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  function download(format: "txt" | "html") {
    if (!active) return;
    const title = (recipe?.title || "申請文書") + "_草稿";
    const escape = (v: string) =>
      v
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const body =
      format === "html"
        ? '<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>' +
          escape(title) +
          "</title><style>body{max-width:760px;margin:48px auto;padding:24px;font:17px/1.9 serif}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}@media print{body{margin:0}}</style><h1>" +
          escape(title) +
          "</h1><p>ChatGPT回存稿 · 內容與校方要求待核對</p><pre>" +
          escape(active.result) +
          "</pre></html>"
        : title + "\nChatGPT回存稿 · 內容與校方要求待核對\n\n" + active.result;
    const url = URL.createObjectURL(
      new Blob([body], {
        type:
          format === "html"
            ? "text/html;charset=utf-8"
            : "text/plain;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = title + "." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="ai-application">
      <header className="studio-heading">
        <div>
          <span className="eyebrow">LTU APPLICATION STUDIO</span>
          <h2>AI 申請與文書工作室</h2>
          <p>用你的真實經歷，寫出屬於你的申請。</p>
        </div>
        <Button onClick={() => setWizard(true)}>啟動全套申請流程</Button>
      </header>
      <p className="studio-account">
        AI由學生自己的ChatGPT執行 · 不使用LTU API額度 ·
        可編輯提示詞，成果貼回後保存
      </p>
      <OpenAdmissionsTools session={active} consent={consent} onSettings={settings=>patch({settings})} saveLabel={saveLabel}/>
      <div className="studio-layout">
        <nav className="studio-nav" aria-label="AI申請任務">
          <button
            className={wizard ? "selected" : ""}
            onClick={() => setWizard(true)}
          >
            全套申請 Agent
          </button>
          {aiRecipes.map((r) => (
            <button
              key={r.id}
              className={!wizard && active?.recipe === r.id ? "selected" : ""}
              onClick={() => choose(r.id)}
            >
              {r.title}
            </button>
          ))}
        </nav>
        <div className="studio-main">
          {wizard ? (
            <ApplicationWizard
              student={student}
              applicationId={appId}
              onApplication={(v) => onFilterChange(v || "all")}
              onComplete={(settings) => choose("suite", settings)}
            />
          ) : (
            <>
              <div className="ai-tools">
                <label>
                  本次申請
                  <select
                    aria-label="AI任務關聯申請"
                    className="writing-select"
                    value={appId}
                    onChange={(e) => {
                      onFilterChange(e.target.value || "all");
                      setActiveId("");
                      setConsent(false);
                      setCopied(false);
                      setSelectedMaterials([]);
                    }}
                  >
                    <option value="">通用準備／尚未選校</option>
                    {student.applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.university || "未命名選校"} · {a.program}
                      </option>
                    ))}
                  </select>
                </label>
                <p>你的資料和成果都可保留在同一份學生檔案。</p>
              </div>
              {!active ? (
                <section className="panel ai-start">
                  <Sparkles size={30} />
                  <h3>先從背景分析開始，或直接選擇一項任務</h3>
                  <p>
                    已有資料可直接貼入；Word、PDF和圖片可在ChatGPT中由學生自行上傳。
                  </p>
                  <Button onClick={() => choose("background")}>
                    開始背景分析
                  </Button>
                </section>
              ) : (
                <div className="ai-editor">
                  <section className="panel">
                    <div className="section-head">
                      <div>
                        <div className="eyebrow">準備給自己的 CHATGPT</div>
                        <h2>{recipe?.title}</h2>
                      </div>
                      <span className="badge">
                        {active.revisions.length
                          ? `已回存${active.revisions.length}版`
                          : "等待在ChatGPT執行"}
                      </span>
                    </div>
                    {["suite", "ps", "cv", "rl", "essay", "motivation", "learning", "portfolio"].includes(
                      active.recipe,
                    ) && (
                      <WritingFields
                        value={
                          active.settings || {
                            ...initialSettings,
                            major: student.major || "",
                          }
                        }
                        single={
                          active.recipe === "suite" ? undefined : active.recipe
                        }
                        onChange={(settings) => {
                          patch({ settings });
                          setConsent(false);
                        }}
                      />
                    )}
                    {!["background", "schools"].includes(active.recipe) && <section className="app-section" aria-label="文書教練五階段"><h3>先問清楚，再寫出屬於你的文書</h3><p>依序補資料、比較主線、確認大綱、協作草稿與審閱修訂。每輪選擇階段後，仍由你複製提示詞到自己的 ChatGPT 執行。</p><div className="ai-actions">{coachingStages.map(([key,label]) => <Button key={key} variant={active.coachingStage === key ? "default" : "outline"} aria-pressed={active.coachingStage === key} onClick={() => { patch({coachingStage:key, ...(active.settings && (key === "draft" || key === "outline") ? {settings:{...active.settings,outlineOnly:key === "outline"}} : {})}); setConsent(false); }}>{label}</Button>)}</div><Button variant="outline" onClick={() => { patch({instructions: recipe!.instruction + "\n\n" + taskBlueprint(recipe!.id)}); setConsent(false); toast.success("已載入加強版提示詞；背景、原稿與成果版本保留，可繼續編輯。"); }}>載入加強版提示詞</Button><p className="muted">舊任務不會自動覆寫自訂提示詞；需要更新時再按載入。文書內容仍由你核對，老師可透過原有流程批註。</p></section>}
                    <label className="field">
                      <span>可修改的任務提示詞</span>
                      <Textarea
                        rows={7}
                        maxLength={20000}
                        value={active.instructions}
                        onChange={(e) => {
                          patch({ instructions: e.target.value });
                          setConsent(false);
                        }}
                      />
                    </label>
                    <details className="app-section">
                      <summary>從經歷素材選擇要帶入的內容</summary>
                      <p className="muted">
                        預設不帶入任何經歷；內部素材須明確選取。只帶入經歷內容，不帶證據連結、聯絡資訊或老師私人追問。
                      </p>
                      <div className="writing-materials">
                        {(student.experiences || []).map((e) => (
                          <label key={e.id} className="writing-check">
                            <input
                              type="checkbox"
                              checked={selectedMaterials.includes(e.id)}
                              onChange={(v) => {
                                setSelectedMaterials(
                                  v.target.checked
                                    ? [...selectedMaterials, e.id]
                                    : selectedMaterials.filter(
                                        (id) => id !== e.id,
                                      ),
                                );
                                setConsent(false);
                              }}
                            />
                            <span>
                              {e.title || "未命名經歷"}
                              <small>
                                {e.internalOnly
                                  ? "內部素材，請確認可提供後才選取"
                                  : "素材仍需自行檢查"}
                              </small>
                            </span>
                          </label>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          patch({
                            context: aiContext(
                              student,
                              appId,
                              selectedMaterials,
                            ),
                          });
                          setConsent(false);
                        }}
                      >
                        重新帶入選定資料（取代下方內容）
                      </Button>
                    </details>
                    <label className="field ai-spaced">
                      <span>
                        提供給ChatGPT的背景、題目與原始資料（可直接修改）
                      </span>
                      <Textarea
                        rows={11}
                        maxLength={30000}
                        value={active.context}
                        onChange={(e) => {
                          patch({ context: e.target.value });
                          setConsent(false);
                        }}
                      />
                    </label>
                    <p className="muted">
                      可以貼入去識別化背景、目標學校官方題目、字數及規定。不要貼密碼、證件號碼或不必要的個人資料。
                    </p>
                    <details className="app-section">
                      <summary>查看／手動複製完整提示詞（含逐篇字數、段落與審稿規格）</summary>
                      <Textarea
                        aria-label="完整ChatGPT提示詞"
                        rows={12}
                        readOnly
                        value={promptFor(active)}
                      />
                    </details>
                    <label className="writing-check">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      我已檢查提示詞、資料與下方既有成果，同意自行提供給我的ChatGPT
                    </label>
                    <div className="ai-actions">
                      <Button disabled={!consent} onClick={copy}>
                        <Copy size={16} />
                        複製完整提示詞
                      </Button>
                      <a
                        className="ai-open-chatgpt"
                        href={CHATGPT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        開啟自己的ChatGPT
                        <ExternalLink size={15} />
                      </a>
                    </div>
                    <p className="muted">
                      {copied
                        ? "已複製。請開啟ChatGPT，登入自己的帳號並貼上；可在對話中繼續調整要求。"
                        : "先複製，再開啟ChatGPT貼上。開啟連結不會自動傳送資料，也不代表已執行AI。"}
                    </p>
                  </section>
                  <section className="panel ai-return">
                    <div className="eyebrow">
                      <ArrowDownToLine size={17} />
                      成果回存
                    </div>
                    <h2>文書編輯器</h2>
                    <p>
                      複製你的分析、選校比較或文書成果貼在這裡。保留提示詞與回存版本，方便繼續修改及老師輔導。
                    </p>
                    <div className="studio-toolbar">
                      <Button
                        variant="outline"
                        disabled={undo === null}
                        onClick={() => {
                          setRedo(active.result);
                          patch({ result: undo! });
                          setUndo(null);
                          setConsent(false);
                        }}
                      >
                        復原
                      </Button>
                      <Button
                        variant="outline"
                        disabled={redo === null}
                        onClick={() => {
                          setUndo(active.result);
                          patch({ result: redo! });
                          setRedo(null);
                          setConsent(false);
                        }}
                      >
                        重做
                      </Button>
                      <Button
                        variant="outline"
                        disabled={!active.result.trim()}
                        onClick={() => download("txt")}
                      >
                        匯出草稿 TXT
                      </Button>
                      <Button
                        variant="outline"
                        disabled={!active.result.trim()}
                        onClick={() => download("html")}
                      >
                        匯出可列印稿
                      </Button>
                    </div>
                    <label className="field">
                      <span>貼回ChatGPT成果／既有稿件</span>
                      <Textarea
                        ref={resultEditor}
                        rows={22}
                        onBlur={() => {
                          const el = resultEditor.current;
                          if (el)
                            setSelection(
                              el.value.slice(
                                el.selectionStart,
                                el.selectionEnd,
                              ),
                            );
                        }}
                        onSelect={() => {
                          const el = resultEditor.current;
                          if (el)
                            setSelection(
                              el.value.slice(
                                el.selectionStart,
                                el.selectionEnd,
                              ),
                            );
                        }}
                        maxLength={50000}
                        value={active.result}
                        onChange={(e) => {
                          setUndo(active.result);
                          setRedo(null);
                          patch({ result: e.target.value });
                          setConsent(false);
                        }}
                      />
                    </label>
                    <div className="studio-count">
                      {active.result.trim().split(/\s+/).filter(Boolean).length}{" "}
                      個空白分隔單詞 · {Array.from(active.result).length} 字元
                    </div>
                    <details className="app-section studio-rewrite">
                      <summary>AI 改寫：選取文字或處理全文</summary>
                      <p>
                        {selection
                          ? "已選取 " + Array.from(selection).length + " 字元"
                          : "未選取文字，將處理全文"}{" "}
                        · 此操作只準備提示詞
                      </p>
                      <div className="studio-toolbar">
                        {[
                          "換個寫法",
                          "修正語法與拼寫",
                          "縮短",
                          "補充細節（不新增事實）",
                          "調整語氣",
                          "翻譯成英文",
                          "拆分長段落",
                        ].map((action) => (
                          <button
                            key={action}
                            onClick={() => setRewrite(action)}
                          >
                            {action}
                          </button>
                        ))}
                      </div>
                      <label>
                        修改要求
                        <input
                          maxLength={1000}
                          value={rewrite}
                          onChange={(e) => setRewrite(e.target.value)}
                          placeholder="可自行修改要求"
                        />
                      </label>
                      <Button
                        disabled={
                          !rewrite.trim() ||
                          !(selection || active.result).trim()
                        }
                        onClick={() => {
                          const el = resultEditor.current;
                          const selected = el
                            ? el.value.slice(el.selectionStart, el.selectionEnd)
                            : selection;
                          const target = selected || active.result;
                          patch({
                            instructions:
                              "請只修改以下指定的文字，保留事實與學生聲音。要求：" +
                              rewrite +
                              "\n\n【指定文字】\n" +
                              target,
                          });
                          setConsent(false);
                          toast.success(
                            "改寫提示詞已準備，請檢查後複製到自己的ChatGPT；目前正文保留。",
                          );
                        }}
                      >
                        準備改寫提示詞
                      </Button>
                    </details>
                    {active.result.trim()&&<section className="app-section" aria-label="逐篇字數核對"><h4>逐篇字數核對</h4>{resultLengthReport(active).map((r,i)=><p key={r.name+i}>{r.name}：{r.count} {r.unit}／上限 {r.limit} {r.count>r.limit?'（超出上限，請修訂）':'（篇幅內）'}</p>)}<p>以 LTU 的空白分隔單詞／字元方式計算；送件前請再核對校方計數器。分析與選校不列為文書。</p></section>}
                    <div className="ai-actions">
                      <Button onClick={saveResult}>
                        <History size={16} />
                        保存一次成果版本
                      </Button>
                      {!["background", "schools"].includes(active.recipe) && (
                        <Button
                          variant="outline"
                          disabled={!active.result.trim()}
                          onClick={importDrafts}
                        >
                          建立文書草稿
                        </Button>
                      )}
                      <Button variant="outline" onClick={onOpenWriting}>
                        查看文書草稿
                      </Button>
                    </div>
                    <p className="muted">
                      最後請按頁面上方「{saveLabel}
                      」。回存不等於已核實，也不會自動送出大學申請。
                    </p>
                    {active.recipe === "suite" && (
                      <p className="notice">
                        全套文書請保留提示詞指定的PS、CV、RL、ESSAY、MOTIVATION、LEARNING、PORTFOLIO區塊標記，再按「建立文書草稿」分開存入。背景策略保留在原始成果中。匯入前請確認內容確實是草稿，而非待補問題。
                      </p>
                    )}
                    {active.revisions.length > 0 && (
                      <details className="app-section">
                        <summary>
                          成果回存紀錄（{active.revisions.length}）
                        </summary>
                        {[...active.revisions].reverse().map((r, i) => (
                          <details key={r.id} className="app-section">
                            <summary>
                              第{active.revisions.length - i}版 ·{" "}
                              {formatWritingTime(r.at)}
                            </summary>
                            <pre className="writing-text">{r.result}</pre>
                            <details>
                              <summary>當時提示詞與資料</summary>
                              <pre className="writing-text">
                                {r.instructions}
                                {"\n\n"}
                                {r.context}
                              </pre>
                            </details>
                          </details>
                        ))}
                      </details>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
