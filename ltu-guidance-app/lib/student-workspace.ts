import { z } from "zod";
import { aiSessionSchema } from "./ai-application.ts";
import {
  experienceSchema,
  taskSchema,
  validateWriting,
  validateWritingTransition,
} from "./writing.ts";
export const studentWorkspaceSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(100),
    major: z.string().max(200),
    entryYear: z.string().max(20),
    countries: z.array(z.string().max(80)).max(10),
    qualification: z.string().max(300),
    ielts: z.string().max(100),
    budget: z.string().max(200),
    ossdCourses: z.string().max(5000),
    applications: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          university: z.string().min(1).max(200),
          program: z.string().max(200),
          officialUrl: z.string().max(300).optional(),
          materials: z.string().max(16000).optional(),
          deadline: z.string().max(100).optional(),
          intake: z.string().max(100).optional(),
        }),
      )
      .max(30),
    experiences: z.array(experienceSchema).max(100),
    aiSessions: z.array(aiSessionSchema).max(40),
    writingTasks: z.array(taskSchema).max(100),
  })
  .strict();
export type StudentWorkspace = z.infer<typeof studentWorkspaceSchema>;
export function blankWorkspace(id: string, name = "學生"): StudentWorkspace {
  return {
    id,
    name,
    major: "",
    entryYear: "",
    countries: [],
    qualification: "",
    ielts: "",
    budget: "",
    ossdCourses: "",
    applications: [],
    experiences: [],
    aiSessions: [],
    writingTasks: [],
  };
}
export function studentWorkspaceError(
  owner: string,
  data: StudentWorkspace,
  previous?: StudentWorkspace,
) {
  if (data.id !== owner) return "不能存取其他學生的檔案。";
  const appIds = data.applications.map((a) => a.id);
  if (new Set(appIds).size !== appIds.length) return "候選申請編號重複。";
  if (new Set(data.aiSessions.map((s) => s.id)).size !== data.aiSessions.length)
    return "AI任務編號重複。";
  if (
    data.aiSessions.some(
      (s) => s.applicationId && !appIds.includes(s.applicationId),
    )
  )
    return "AI任務不屬於此申請。";
  if (
    data.writingTasks.some(
      (t) => t.reviews.length || t.studentConfirmation || t.submission,
    )
  )
    return "學生不能建立老師審核或正式送件紀錄。";
  if (data.experiences.some((e) => e.verification !== "學生陳述" || e.followup))
    return "學生素材只能標示為學生陳述。";
  return (
    validateWriting(data) ||
    (previous ? validateWritingTransition(previous, data) : null)
  );
}
