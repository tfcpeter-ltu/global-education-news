import { z } from "zod";

export const categories = [
  "課程／專題",
  "自主學習",
  "社團",
  "競賽",
  "服務",
  "工作",
  "家庭責任",
  "創作",
  "運動",
  "其他",
] as const;
export const writingStages = [
  "收集素材",
  "大綱討論",
  "學生初稿",
  "師生修訂",
  "待審核",
] as const;
const text = z.string().max(16000);
const short = z.string().max(300);
const id = z.string().min(1).max(100);
export const experienceSchema = z.object({
  id,
  title: short,
  category: z.enum(categories),
  start: short,
  end: short,
  role: short,
  context: text,
  actions: text,
  outcome: text,
  reflection: text,
  connection: text,
  evidence: text,
  verification: z.enum(["學生陳述", "已訪談確認", "附件已核對", "待釐清"]),
  internalOnly: z.boolean(),
  followup: text,
});
export type Experience = z.infer<typeof experienceSchema>;
const requirementSchema = z.object({
  prompt: text,
  source: short,
  checkedAt: short,
  limit: z.number().int().min(0).max(50000),
  unit: z.enum(["單詞", "字元", "不限"]),
  deadline: short,
  zone: short,
  policy: text,
});
export type Requirement = z.infer<typeof requirementSchema>;
const reviewSchema = z.object({
  versionId: id,
  reviewer: short.min(1),
  at: short,
  checks: z.array(z.string()).max(10),
});
const versionSchema = z.object({
  id,
  applicationId: short,
  documentType: short,
  number: z.number().int().positive(),
  text,
  createdAt: short,
  author: short.min(1),
  summary: short,
  requirement: requirementSchema,
  materialSnapshots: z.array(experienceSchema).max(100),
});
export type WritingVersion = z.infer<typeof versionSchema>;
export const taskSchema = z.object({
  id,
  title: short,
  type: z.enum(["個人陳述", "命題文書", "簡歷 CV", "推薦人素材", "作品說明", "動機信", "學習歷程"]),
  applicationId: short,
  owner: short,
  stage: z.enum(writingStages),
  requirement: requirementSchema,
  materialIds: z.array(id).max(100),
  outline: text,
  draft: text,
  versions: z.array(versionSchema).max(50),
  reviews: z.array(reviewSchema).max(100),
  studentConfirmation: z
    .object({
      versionId: id,
      at: short,
      recordedBy: short.min(1),
      method: short.min(1),
    })
    .nullable(),
  submission: z
    .object({
      versionId: id,
      at: short.min(1),
      by: short.min(1),
      receipt: text.min(1),
    })
    .nullable(),
});
export type WritingTask = z.infer<typeof taskSchema>;
export const checkLabels = [
  "回應官方題目",
  "事實與素材相符",
  "個人貢獻清楚",
  "篇幅與格式合規",
  "學校科系正確",
  "工具使用符合校規",
] as const;
export function newExperience(): Experience {
  return {
    id: crypto.randomUUID(),
    title: "",
    category: "課程／專題",
    start: "",
    end: "",
    role: "",
    context: "",
    actions: "",
    outcome: "",
    reflection: "",
    connection: "",
    evidence: "",
    verification: "學生陳述",
    internalOnly: true,
    followup: "",
  };
}
export function newTask(applicationId = ""): WritingTask {
  return {
    id: crypto.randomUUID(),
    title: "",
    type: "個人陳述",
    applicationId,
    owner: "",
    stage: "收集素材",
    requirement: {
      prompt: "",
      source: "",
      checkedAt: "",
      limit: 0,
      unit: "單詞",
      deadline: "",
      zone: "",
      policy: "",
    },
    materialIds: [],
    outline: "",
    draft: "",
    versions: [],
    reviews: [],
    studentConfirmation: null,
    submission: null,
  };
}
export function wordCount(value: string, unit: Requirement["unit"]) {
  return unit === "字元"
    ? Array.from(value).length
    : value.trim()
      ? value.trim().split(/\s+/u).length
      : 0;
}
export function currentVersion(t: WritingTask) {
  return t.versions.at(-1);
}
export function matchesVersion(t: WritingTask) {
  const v = currentVersion(t);
  return (
    !!v &&
    v.applicationId === t.applicationId &&
    v.documentType === t.type &&
    v.text === t.draft &&
    contentJson(v.requirement) === contentJson(t.requirement) &&
    contentJson(v.materialSnapshots.map((e) => e.id).sort()) ===
      contentJson([...t.materialIds].sort())
  );
}
export function approved(t: WritingTask) {
  const v = currentVersion(t);
  return (
    !!v &&
    matchesVersion(t) &&
    t.reviews.some(
      (r) =>
        r.versionId === v.id && checkLabels.every((c) => r.checks.includes(c)),
    ) &&
    t.studentConfirmation?.versionId === v.id
  );
}
export function taskStatus(t: WritingTask) {
  return t.submission
    ? "已記錄提交"
    : approved(t)
      ? "可定稿"
      : !matchesVersion(t) && t.versions.length
        ? "有新修改"
        : t.stage;
}
export function readyErrors(t: WritingTask) {
  const r = t.requirement;
  const errors: string[] = [];
  if (!t.title.trim()) errors.push("文書名稱");
  if (
    !r.prompt.trim() ||
    !/^https:\/\//.test(r.source) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(r.checkedAt)
  )
    errors.push("官方題目、HTTPS來源與核對日期");
  if (!r.policy.trim()) errors.push("工具使用規定");
  if (r.unit !== "不限" && (!r.limit || wordCount(t.draft, r.unit) > r.limit))
    errors.push("篇幅上限");
  if (!t.draft.trim()) errors.push("文書正文");
  if (!matchesVersion(t)) errors.push("將目前修改另存版本");
  return errors;
}
export function validateWriting(student: {
  applications: { id: string }[];
  experiences?: unknown;
  writingTasks?: unknown;
}) {
  const result = z
    .object({
      experiences: z.array(experienceSchema).max(100),
      writingTasks: z.array(taskSchema).max(100),
    })
    .safeParse({
      experiences: student.experiences ?? [],
      writingTasks: student.writingTasks ?? [],
    });
  if (!result.success) return "經歷或文書資料格式不正確，請檢查欄位及長度。";
  const { experiences, writingTasks } = result.data;
  if (
    new Set(experiences.map((e) => e.id)).size !== experiences.length ||
    new Set(writingTasks.map((t) => t.id)).size !== writingTasks.length
  )
    return "經歷或文書編號重複。";
  for (const t of writingTasks) {
    if (
      t.applicationId &&
      !student.applications.some((a) => a.id === t.applicationId)
    )
      return "文書關聯的申請不屬於此學生。";
    if (t.materialIds.some((mid) => !experiences.some((e) => e.id === mid)))
      return "文書引用的經歷不存在。";
    if (new Set(t.versions.map((v) => v.id)).size !== t.versions.length)
      return "文書版本編號重複。";
    if (
      t.reviews.some((r) => !t.versions.some((v) => v.id === r.versionId)) ||
      (t.studentConfirmation &&
        !t.versions.some((v) => v.id === t.studentConfirmation?.versionId))
    )
      return "審閱紀錄對應的版本不存在。";
    if (t.submission) {
      const v = t.versions.find((v) => v.id === t.submission?.versionId);
      if (
        !v ||
        !t.reviews.some(
          (r) =>
            r.versionId === v.id &&
            checkLabels.every((c) => r.checks.includes(c)),
        ) ||
        t.studentConfirmation?.versionId !== v.id
      )
        return "提交版本須先完成老師審閱與學生確認紀錄。";
    }
  }
  return null;
}

// JSONB may reorder object keys. Compare content while preserving array order.
function contentJson(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
      : item,
  );
}

// Existing versions and submitted records are append-only even for a stale editor.
export function validateWritingTransition(
  previous: { writingTasks?: WritingTask[] },
  next: { writingTasks?: WritingTask[] },
) {
  for (const old of previous.writingTasks || []) {
    const task = next.writingTasks?.find((t) => t.id === old.id);
    if (!task) return "已有文書不可直接移除，請保留歷史紀錄。";
    if (old.submission && contentJson(old) !== contentJson(task))
      return "已提交文書不可覆寫，請另建補件任務。";
    if (
      old.versions.some(
        (v) =>
          contentJson(task.versions.find((n) => n.id === v.id)) !==
          contentJson(v),
      )
    )
      return "歷史版本不可覆寫或移除。";
    if (
      old.reviews.some(
        (r) =>
          !task.reviews.some((n) => contentJson(n) === contentJson(r)),
      )
    )
      return "既有審閱紀錄不可移除。";
  }
  for (const task of next.writingTasks || []) {
    const old = previous.writingTasks?.find((t) => t.id === task.id);
    const added = task.reviews.filter(
      (r) => !old?.reviews.some((n) => contentJson(n) === contentJson(r)),
    );
    if (
      added.some(
        (r) =>
          r.versionId !== currentVersion(task)?.id ||
          !checkLabels.every((c) => r.checks.includes(c)),
      ) ||
      (added.length && readyErrors(task).length)
    )
      return "新增審閱必須對應目前已另存且符合要求的版本。";
    if (
      task.studentConfirmation &&
      contentJson(task.studentConfirmation) !==
        contentJson(old?.studentConfirmation) &&
      (!matchesVersion(task) ||
        task.studentConfirmation.versionId !== currentVersion(task)?.id)
    )
      return "學生確認須對應目前已另存版本。";
    if (
      task.submission &&
      !old?.submission &&
      (!task.applicationId || !approved(task) || readyErrors(task).length)
    )
      return "提交前請完成申請關聯、篇幅核對與目前版本的雙重確認。";
  }
  return null;
}

