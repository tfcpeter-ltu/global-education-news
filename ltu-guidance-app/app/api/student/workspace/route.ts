import { sameRequestOrigin } from "@/lib/request-origin";
import { user, rest } from "@/lib/database";
import {
  blankWorkspace,
  studentWorkspaceSchema,
  studentWorkspaceError,
  type StudentWorkspace,
} from "@/lib/student-workspace";
type CloudRow = { data: StudentWorkspace; version: number; updated_at: string };
const table = "ltu_student_preview_accounts";
const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
export const dynamic = "force-dynamic";
async function identity(req: Request) {
  const u = await user(req);
  return u?.id && u.email_confirmed_at && !u.is_anonymous ? u : null;
}
export async function GET(req: Request) {
  const u = await identity(req);
  if (!u) return json({ error: "請先登入並完成Email驗證" }, 401);
  const r = await rest(
    req,
    `${table}?user_id=eq.${u.id}&select=data,version,updated_at`,
  );
  if (!r.ok) return json({ error: "雲端載入失敗，請稍後重試" }, 503);
  const rows = (await r.json()) as CloudRow[];
  const row = rows[0];
  return json(
    row
      ? { student: row.data, version: row.version, savedAt: row.updated_at }
      : { student: blankWorkspace(u.id), version: 0, savedAt: null },
  );
}
export async function PUT(req: Request) {
  if (!sameRequestOrigin(req)) return json({ error: "無效請求來源" }, 403);
  const u = await identity(req);
  if (!u) return json({ error: "請先登入並完成Email驗證" }, 401);
  const raw = await req.text();
  if (raw.length > 250000)
    return json({ error: "資料過大，請先下載保留成果" }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "資料格式不正確" }, 400);
  }
  const parsed = studentWorkspaceSchema.safeParse(body.student);
  if (!parsed.success) return json({ error: "學生資料格式或長度不正確" }, 400);
  const v = body.version;
  if (!Number.isInteger(v) || v < 0) return json({ error: "版本不正確" }, 400);
  const prior = await rest(
    req,
    `${table}?user_id=eq.${u.id}&select=data,version`,
  );
  if (!prior.ok) return json({ error: "無法核對雲端版本" }, 503);
  const rows = (await prior.json()) as CloudRow[];
  const old = rows[0];
  if ((old?.version || 0) !== v)
    return json({ error: "雲端已有新版本，請保留輸入後重新載入。" }, 409);
  const error = studentWorkspaceError(u.id, parsed.data, old?.data);
  if (error) return json({ error }, 403);
  const path = old ? `${table}?user_id=eq.${u.id}&version=eq.${v}` : table;
  const saved = await rest(req, path, {
    method: old ? "PATCH" : "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(
      old ? { data: parsed.data } : { user_id: u.id, data: parsed.data },
    ),
  });
  if (!saved.ok)
    return json(
      {
        error:
          saved.status === 409
            ? "資料已建立，請重新載入"
            : "雲端儲存失敗，請保留目前輸入",
      },
      saved.status === 409 ? 409 : 503,
    );
  const out = (await saved.json()) as CloudRow[];
  if (!out.length)
    return json({ error: "雲端版本衝突，請保留輸入後重新載入" }, 409);
  return json({ version: out[0].version, savedAt: out[0].updated_at });
}
