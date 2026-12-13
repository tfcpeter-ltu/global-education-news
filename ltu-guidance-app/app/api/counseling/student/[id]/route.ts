import {
  counselor,
  rows,
  json,
  failure,
  body,
  previewTables as t,
} from "@/lib/counseling-server";
import { uuid, feedbackInput } from "@/lib/counseling";
import { sameRequestOrigin } from "@/lib/request-origin";
import { type StudentWorkspace } from "@/lib/student-workspace";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(req: Request, ctx: Context) {
  try {
    const c = await counselor(req);
    if (!c) return json({ error: "請先登入" }, 401);
    if (!c.admin && !c.teacher) return json({ error: "尚未取得輔導權限" }, 403);
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return json({ error: "無效學生" }, 400);
    const students = await rows<{ data: StudentWorkspace; version: number }>(
      req,
      t.students + "?select=data,version&user_id=eq." + id,
    );
    if (!students.length) return json({ error: "學生不存在或未指派給你" }, 404);
    const [feedback, replies] = await Promise.all([
      rows(req, t.feedback + "?student_id=eq." + id + "&order=created_at.desc"),
      rows(req, t.replies + "?student_id=eq." + id + "&order=created_at"),
    ]);
    return json({
      student: students[0].data,
      version: students[0].version,
      feedback,
      replies,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request, ctx: Context) {
  if (!sameRequestOrigin(req)) return json({ error: "無效來源" }, 403);
  try {
    const c = await counselor(req);
    if (!c) return json({ error: "請先登入" }, 401);
    if (!c.teacher)
      return json({ error: "僅已核准且負責此生的老師可批註" }, 403);
    const { id } = await ctx.params;
    if (!uuid.safeParse(id).success) return json({ error: "無效學生" }, 400);
    const d = feedbackInput.safeParse(await body(req));
    if (!d.success) return json({ error: "批註格式不正確，內容限4000字" }, 400);
    await rows(req, t.feedback, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ student_id: id, ...d.data }),
    });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
