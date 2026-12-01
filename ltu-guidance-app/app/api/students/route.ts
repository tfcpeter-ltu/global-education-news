import {isBlythGraduate} from '@/lib/blyth-graduation';
import type {BlythRoster} from '@/lib/blyth-progress';
import { validateAiSessions } from "@/lib/ai-application";
import { validateWriting, validateWritingTransition } from "@/lib/writing";
import { rest, user, staff } from "@/lib/database";
import seed from "@/data/seed.json";
export const dynamic = "force-dynamic";
const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
export async function GET(req: Request) {
  const actor = await user(req);
  if (!actor) return json({ error: "請先登入" }, 401);
  if (!(await staff(req, actor)))
    return json({ error: "此入口僅限已核准教師或管理員" }, 403);
  try {
    const [studentsRes, consultsRes, metadataRes, blythRes] = await Promise.all([
      rest(req, "guidance_students?select=id,data,version,updated_at&order=id"),
      rest(req, "guidance_consultations?select=id,student_id,data&order=id"),
      rest(req, "guidance_metadata?select=data&key=eq.unassigned&limit=1"),
      rest(req, "guidance_blyth_roster?select=guidance_id,profile&guidance_id=not.is.null&limit=2000"),
    ]);
    if (!studentsRes.ok || !consultsRes.ok || !metadataRes.ok || !blythRes.ok)
      throw Error("query failed");
    const rows: any[] = await studentsRes.json(),
      consultations: any[] = await consultsRes.json(),
      metadata: any[] = await metadataRes.json();
    const graduates = new Set((await blythRes.json() as BlythRoster[]).filter(r=>isBlythGraduate(r.profile)).map(r=>r.guidance_id));
    const consults = (id: string) =>
      consultations.filter((r) => r.student_id === id).map((r) => r.data);
    return json({
      canManageZones: ["tfcpeter@gmail.com","blythacademy.taiwan@gmail.com","editor.jsti.ltu@gmail.com"].includes((actor.email||"").toLowerCase()),
      students: rows.map((r) => ({
        ...r.data,
        ...(graduates.has(r.id)?{admissionsZone:"graduated"}:{}),
        version: r.version,
        updatedAt: r.updated_at,
        consultations: consults(r.id),
      })),
      unassigned: metadata[0]?.data ?? seed.unassigned,
      archiveSheets: seed.archiveSheets,
      aiReady: false,
    });
  } catch (e) {
    console.error(e);
    return json({ error: "資料庫載入失敗，請重新整理。" }, 503);
  }
}
export async function POST(req: Request) {
  const actor = await user(req);
  if (!actor) return json({ error: "請先登入" }, 401);
  if (!(await staff(req, actor)))
    return json({ error: "此入口僅限已核准教師或管理員" }, 403);
  if (req.headers.get("origin") !== new URL(req.url).origin)
    return json({ error: "無效請求" }, 403);
  try {
    const s: any = await req.json();
    if (
      !s.id ||
      typeof s.name !== "string" ||
      !s.name.trim() ||
      JSON.stringify(s).length > 250000 ||
      !Array.isArray(s.applications) ||
      !Array.isArray(s.countries)
    )
      return json({ error: "請填寫姓名，並檢查資料格式及長度" }, 400);
    const v = Number(s.version || 0);
    let previous: any = {};
    if (v) {
      const prior = await rest(
        req,
        `guidance_students?id=eq.${encodeURIComponent(s.id)}&select=data,version&limit=1`,
      );
      if (!prior.ok) return json({ error: "無法核對目前紀錄，請重試。" }, 503);
      const records: any[] = await prior.json();
      if (!records.length || records[0].version !== v)
        return json(
          { error: "其他視窗已更新此學生，請保留輸入後重新載入。" },
          409,
        );
      previous = records[0].data;
      if (!("experiences" in s) && previous.experiences)
        s.experiences = previous.experiences;
      if (!("writingTasks" in s) && previous.writingTasks)
        s.writingTasks = previous.writingTasks;
    }
    if (!("aiSessions" in s) && previous.aiSessions)
      s.aiSessions = previous.aiSessions;
    const aiError = validateAiSessions(s);
    if (aiError) return json({ error: aiError }, 400);
    const writingError =
      validateWriting(s) || validateWritingTransition(previous, s);
    if (writingError) return json({ error: writingError }, 400);
    delete s.consultations;
    delete s.version;
    delete s.updatedAt;
    const now = new Date().toISOString();
    let response: Response;
    if (v) {
      response = await rest(
        req,
        `guidance_students?id=eq.${encodeURIComponent(s.id)}&version=eq.${v}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ data: s, version: v + 1, updated_at: now }),
        },
      );
    } else {
      response = await rest(req, "guidance_students", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          id: s.id,
          data: s,
          version: 1,
          updated_at: now,
        }),
      });
    }
    if (!response.ok) throw Error(await response.text());
    const saved: any[] = await response.json();
    if (!saved.length)
      return json(
        { error: "其他視窗已更新此學生。請先保留您的內容，再重新載入。" },
        409,
      );
    const cs = await rest(
      req,
      `guidance_consultations?select=data&student_id=eq.${encodeURIComponent(s.id)}&order=id`,
    );
    const consultationRows: any[] = cs.ok ? await cs.json() : [];
    const consultations = consultationRows.map((r: any) => r.data);
    return json({
      ...s,
      version: v ? v + 1 : 1,
      updatedAt: now,
      consultations,
    });
  } catch (e) {
    console.error(e);
    return json({ error: "儲存失敗，您的輸入仍保留，請重試。" }, 500);
  }
}
