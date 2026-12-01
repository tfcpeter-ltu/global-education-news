"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type AiStudent, type WritingSettings } from "@/lib/ai-application";
export const initialSettings: WritingSettings = {
  degree: "大學本科",
  major: "",
  documents: ["PS", "CV", "RL", "ESSAY"],
  length: 650,
  unit: "英文單詞",
  language: "英文",
  outlineOnly: true,
  essay: "",
  focus: "",
  recommender: "",
  template: "精簡學術履歷",
};
const docs = [
  ["PS", "個人陳述 PS"],
  ["CV", "履歷 CV"],
  ["RL", "推薦人素材"],
  ["ESSAY", "小 Essay／命題文書"],
  ["MOTIVATION", "動機信"],
  ["LEARNING", "學習歷程"],
  ["PORTFOLIO", "作品集 Portfolio"],
] as const;
export function WritingFields({
  value,
  onChange,
  single,
}: {
  value: WritingSettings;
  onChange: (v: WritingSettings) => void;
  single?: string;
}) {
  const patch = (p: Partial<WritingSettings>) => onChange({ ...value, ...p });
  return (
    <div className="studio-fields">
      <div className="studio-field-row">
        <label>
          目標篇幅
          <input
            aria-label="目標篇幅"
            type="number"
            min={50}
            max={5000}
            value={value.length}
            onChange={(e) =>
              patch({
                length: Math.max(
                  50,
                  Math.min(5000, Number(e.target.value) || 50),
                ),
              })
            }
          />
        </label>
        <label>
          計算方式
          <select
            value={value.unit}
            onChange={(e) =>
              patch({ unit: e.target.value as WritingSettings["unit"] })
            }
          >
            <option>英文單詞</option>
            <option>中文字元</option>
          </select>
        </label>
        <label>
          輸出語言
          <select
            value={value.language}
            onChange={(e) => patch({ language: e.target.value })}
          >
            <option>英文</option>
            <option>繁體中文</option>
          </select>
        </label>
      </div>
      {(["ps", "motivation", "learning", "portfolio"].includes(single || "") || !single) && (
        <label className="writing-check">
          <input
            type="checkbox"
            checked={value.outlineOnly}
            onChange={(e) => patch({ outlineOnly: e.target.checked })}
          />
          先寫大綱，確認主線後再寫正文
        </label>
      )}
      {true && (
        <label>
          校方題目、格式與官方來源
          <Textarea
            rows={3}
            maxLength={5000}
            value={value.essay}
            onChange={(e) => patch({ essay: e.target.value })}
            placeholder="貼入官方題目、申請年度、來源網址；尚未確認可留空，AI應先提問。"
          />
        </label>
      )}
      {(single === "rl" || (!single && value.documents.includes("RL"))) && (
        <label>
          推薦人資料與親自觀察的事例
          <Textarea
            rows={3}
            maxLength={3000}
            value={value.recommender}
            onChange={(e) => patch({ recommender: e.target.value })}
            placeholder="身分、認識期間、授課或合作情境；無須提供聯絡方式。"
          />
        </label>
      )}
      {(single === "cv" || (!single && value.documents.includes("CV"))) && (
        <label>
          CV組織風格
          <select
            value={value.template}
            onChange={(e) => patch({ template: e.target.value })}
          >
            <option>精簡學術履歷</option>
            <option>活動與領導經驗優先</option>
            <option>專題與技能優先</option>
          </select>
        </label>
      )}
      <label>英文協助程度<select value={value.englishLevel || "尚待確認"} onChange={(e) => patch({englishLevel:e.target.value})}><option>尚待確認</option><option>能自行寫作，協助結構與校對</option><option>可閱讀英文，需要表達與語氣協助</option><option>先用中文釐清內容，再逐段學習英文</option></select></label>
      <label>我自己的寫作樣本（選填）<Textarea rows={3} maxLength={3000} value={value.voiceSample || ""} onChange={(e) => patch({voiceSample:e.target.value})} placeholder="貼一小段自己寫的文字，讓協作保留你的語氣。"/></label>
      <label>已查證的學校特色與來源<Textarea rows={3} maxLength={5000} value={value.schoolFacts || ""} onChange={(e) => patch({schoolFacts:e.target.value})} placeholder="課程、教學方式或資源，附官方網址；未確認就留待查。"/></label>
      <label>素材事實與待補證據<Textarea rows={4} maxLength={5000} value={value.evidenceNotes || ""} onChange={(e) => patch({evidenceNotes:e.target.value})} placeholder="時間、本人角色、實際行動、成果、反思；作品集補作品與迭代過程，學習歷程補方法與證據。請勿貼不必要個資。"/></label>
      <label>
        自訂側重點
        <Textarea
          rows={3}
          maxLength={5000}
          value={value.focus}
          onChange={(e) => patch({ focus: e.target.value })}
          placeholder="例如：突出我在問卷專題中的個人貢獻，語氣自然，避免空泛稱讚。"
        />
      </label>
    </div>
  );
}
export default function ApplicationWizard({
  student,
  applicationId,
  onApplication,
  onComplete,
}: {
  student: AiStudent;
  applicationId: string;
  onApplication: (v: string) => void;
  onComplete: (settings: WritingSettings) => void;
}) {
  const [step, setStep] = useState(0);
  const [settings, setSettings] = useState<WritingSettings>({
    ...initialSettings,
    major: student.major || "",
  });
  const application = student.applications.find((a) => a.id === applicationId);
  const titles = ["申請方向", "目標學校", "文書類型", "寫作細節", "準備執行"];
  return (
    <section className="studio-wizard">
      <div className="studio-wizard-heading">
        <span className="eyebrow">APPLICATION AGENT</span>
        <h2>從你的背景，到一整套申請文書。</h2>
        <p>逐步確認方向、學校和文書要求，再帶到自己的ChatGPT討論與寫作。</p>
      </div>
      <ol className="studio-steps">
        {titles.map((t, i) => (
          <li key={t} aria-current={step === i ? "step" : undefined}>
            <span>{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      <div className="studio-step-body">
        <small>第 {step + 1} 步，共 5 步</small>
        <h3>{titles[step]}</h3>
        {step === 0 && (
          <>
            <p>
              目前學生：{student.name}
              。先確認學位與科系；尚未確定可先做背景分析。
            </p>
            <label>
              申請學位
              <select
                value={settings.degree}
                onChange={(e) =>
                  setSettings({ ...settings, degree: e.target.value })
                }
              >
                <option>大學本科</option>
                <option>碩士</option>
                <option>博士</option>
                <option>尚待探索</option>
              </select>
            </label>
            <label>
              科系／探索方向
              <input
                maxLength={200}
                value={settings.major}
                onChange={(e) =>
                  setSettings({ ...settings, major: e.target.value })
                }
                placeholder="例如：資訊科學"
              />
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <p>
              沿用學生檔案中的選校申請。尚未選校可先做通用規劃，稍後到「選校與申請」新增。
            </p>
            <label>
              目標學校
              <select
                value={applicationId}
                onChange={(e) => onApplication(e.target.value)}
              >
                <option value="">通用準備／尚未選校</option>
                {student.applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.university} · {a.program}
                  </option>
                ))}
              </select>
            </label>
            <div className="studio-summary">
              {application
                ? `${application.university} · ${application.program}`
                : "尚未選定學校，不會假造校方題目。"}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p>按申請需要選取；只產出選中的文件。</p>
            <div className="studio-doc-choices">
              {docs.map(([id, label]) => (
                <label
                  key={id}
                  className={settings.documents.includes(id) ? "chosen" : ""}
                >
                  <input
                    type="checkbox"
                    checked={settings.documents.includes(id)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        documents: e.target.checked
                          ? [...settings.documents, id]
                          : settings.documents.filter((d) => d !== id),
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <WritingFields value={settings} onChange={setSettings} />
        )}
        {step === 4 && (
          <>
            <div className="studio-summary">
              <b>
                {settings.degree} · {settings.major || "方向待探索"}
              </b>
              <p>{application?.university || "通用申請準備"}</p>
              <p>
                {settings.documents.join(" / ")} · 每份目標 {settings.length}{" "}
                {settings.unit} · {settings.language}
              </p>
              <p>
                {settings.outlineOnly
                  ? "先討論大綱，再寫正文"
                  : "依校方規定協助草稿"}
              </p>
            </div>
            <p>
              下一步開啟寫作工作區，檢查要提供的背景與提示詞。複製後由你在自己的ChatGPT執行，貼回成果即可分別保存文書。
            </p>
          </>
        )}
        <div className="ai-actions">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              上一步
            </Button>
          )}
          {step < 4 ? (
            <Button
              disabled={step === 2 && !settings.documents.length}
              onClick={() => setStep(step + 1)}
            >
              確認並繼續
            </Button>
          ) : (
            <Button onClick={() => onComplete(settings)}>
              開啟全套文書工作區
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
