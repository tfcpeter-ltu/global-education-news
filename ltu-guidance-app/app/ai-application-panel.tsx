"use client";
import { useState } from "react";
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
  CHATGPT_URL,
  type AiSession,
  type AiStudent,
  type RecipeId,
} from "@/lib/ai-application";
import { formatWritingTime } from "@/lib/writing-display";

export default function AiApplicationPanel({
  student,
  onChange,
  onWriting,
  onOpenWriting,
  applicationFilter,
  onFilterChange,
}: {
  student: AiStudent;
  onChange: (sessions: AiSession[]) => void;
  onWriting: (tasks: NonNullable<AiStudent["writingTasks"]>) => void;
  onOpenWriting: () => void;
  applicationFilter: string;
  onFilterChange: (v: string) => void;
}) {
  const sessions = student.aiSessions || [];
  const [activeId, setActiveId] = useState("");
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [copied, setCopied] = useState(false);
  const appId = applicationFilter === "all" ? "" : applicationFilter;
  const visible = sessions.filter((s) => s.applicationId === appId);
  const active = visible.find((s) => s.id === activeId) || visible.at(-1);
  const recipe = aiRecipes.find((r) => r.id === active?.recipe);
  function choose(kind: RecipeId) {
    const old = visible.find((s) => s.recipe === kind);
    if (old) {
      setActiveId(old.id);
    } else {
      if (sessions.length >= 40) {
        toast.error("已達40個AI任務上限。");
        return;
      }
      const next = newAiSession(kind, student, appId);
      onChange([...sessions, next]);
      setActiveId(next.id);
    }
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
          instructions: active.instructions,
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
  return (
    <div className="ai-application">
      <section className="ai-hero">
        <div className="eyebrow">
          <Sparkles size={18} />
          LTU AI APPLICATION STUDIO
        </div>
        <h2>用你自己的 ChatGPT，完成大學申請準備。</h2>
        <p>
          從背景分析、選校到全套文書：LTU幫你準備可修改的提示詞，你在自己的ChatGPT討論與修改，再將成果存回學生檔案。
        </p>
        <div className="ai-flow">
          <span>選擇任務</span>
          <span>編輯提示詞與資料</span>
          <span>自己的ChatGPT執行</span>
          <span>成果回存LTU</span>
        </div>
        <div className="ai-account">
          使用學生自己的帳號與方案限制 · 不使用LTU的OpenAI API額度 ·
          本頁不會代你登入或讀取ChatGPT對話
        </div>
      </section>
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
      <div className="ai-recipe-grid">
        {aiRecipes.map((r) => (
          <button
            key={r.id}
            className={
              active?.recipe === r.id ? "ai-recipe selected" : "ai-recipe"
            }
            aria-pressed={active?.recipe === r.id}
            onClick={() => choose(r.id)}
          >
            <small>{r.tag}</small>
            <b>{r.title}</b>
            <span>{r.description}</span>
          </button>
        ))}
      </div>
      {!active ? (
        <section className="panel ai-start">
          <Sparkles size={30} />
          <h3>先從背景分析開始，或直接選擇一項任務</h3>
          <p>
            已有資料可直接貼入；Word、PDF和圖片可在ChatGPT中由學生自行上傳。
          </p>
          <Button onClick={() => choose("background")}>開始背景分析</Button>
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
                            : selectedMaterials.filter((id) => id !== e.id),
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
                    context: aiContext(student, appId, selectedMaterials),
                  });
                  setConsent(false);
                }}
              >
                重新帶入選定資料（取代下方內容）
              </Button>
            </details>
            <label className="field ai-spaced">
              <span>提供給ChatGPT的背景、題目與原始資料（可直接修改）</span>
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
              <summary>查看／手動複製完整提示詞</summary>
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
            <h2>把ChatGPT成果帶回LTU</h2>
            <p>
              複製你的分析、選校比較或文書成果貼在這裡。保留提示詞與回存版本，方便繼續修改及老師輔導。
            </p>
            <label className="field">
              <span>貼回ChatGPT成果／既有稿件</span>
              <Textarea
                rows={14}
                maxLength={50000}
                value={active.result}
                onChange={(e) => {
                  patch({ result: e.target.value });
                  setConsent(false);
                }}
              />
            </label>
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
              最後請按頁面上方「儲存紀錄」；預覽則按「儲存示範資料」。回存不等於已核實，也不會自動送出大學申請。
            </p>
            {active.recipe === "suite" && (
              <p className="notice">
                全套文書請保留提示詞指定的PS、CV、RL、ESSAY區塊標記，再按「建立文書草稿」分開存入。背景策略保留在原始成果中。匯入前請確認內容確實是草稿，而非待補問題。
              </p>
            )}
            {active.revisions.length > 0 && (
              <details className="app-section">
                <summary>成果回存紀錄（{active.revisions.length}）</summary>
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
    </div>
  );
}
