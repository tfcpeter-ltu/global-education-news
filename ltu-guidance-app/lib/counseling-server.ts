import { rest, user } from "./database";
export const previewTables = {
  teachers: "ltu_preview_teacher_profiles",
  bindings: "ltu_preview_bindings",
  feedback: "ltu_preview_feedback",
  replies: "ltu_preview_feedback_replies",
  students: "ltu_student_preview_accounts",
};
export const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
export async function rows<T>(
  req: Request,
  path: string,
  init?: RequestInit,
): Promise<T[]> {
  const r = await rest(req, path, {
    ...init,
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const d = (await r.json()) as { code?: string };
    throw Object.assign(Error("雲端操作未完成，請重新載入後重試。"), {
      status:
        d.code === "40001"
          ? 409
          : r.status === 403
            ? 403
            : d.code === "23514"
              ? 400
              : r.status === 409
                ? 409
                : 503,
    });
  }
  return (await r.json()) as T[];
}
export async function counselor(req: Request) {
  const u = await user(req);
  if (!u?.email_confirmed_at || u.is_anonymous) return null;
  const [admins, teachers] = await Promise.all([
    rows<{ user_id: string }>(
      req,
      "ltu_preview_admins?select=user_id&user_id=eq." + u.id,
    ),
    rows<{ user_id: string; name: string; status: string }>(
      req,
      previewTables.teachers + "?select=user_id,name,status&user_id=eq." + u.id,
    ),
  ]);
  return {
    user: u,
    admin:
      admins.length > 0 ||
      [
        "blythacademy.taiwan@gmail.com",
        "tfcpeter@gmail.com",
        "editor.jsti.ltu@gmail.com",
      ].includes((u.email || "").toLowerCase()),
    teacher: teachers[0]?.status === "approved",
    profile: teachers[0] || null,
  };
}
export function failure(e: unknown) {
  const err = e as { status?: number };
  return json(
    {
      error:
        err.status === 409
          ? "內容或設定已更新，請重新載入後再操作。"
          : "無法完成操作，請核對權限與輸入後重試。",
    },
    err.status || 503,
  );
}
export async function body(req: Request) {
  const raw = await req.text();
  if (raw.length > 10000)
    throw Object.assign(Error("too large"), { status: 413 });
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(Error("invalid body"), { status: 400 });
  }
}
