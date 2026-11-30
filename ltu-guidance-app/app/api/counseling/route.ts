import { z } from "zod";
import {
  counselor,
  rows,
  json,
  failure,
  body,
  previewTables as t,
} from "@/lib/counseling-server";
import { sameRequestOrigin } from "@/lib/request-origin";
import { uuid } from "@/lib/counseling";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const c = await counselor(req);
    if (!c) return json({ error: "請先登入並驗證Email" }, 401);
    const [teachers, students, bindings] = await Promise.all([
      rows(
        req,
        t.teachers +
          "?select=user_id,name,email,status,reviewed_at&order=created_at",
      ),
      c.admin || c.teacher
        ? rows(
            req,
            t.students +
              "?select=user_id,name:data->>name,version,updated_at&order=updated_at.desc",
          )
        : [],
      rows(req, t.bindings + "?select=*&order=created_at"),
    ]);
    return json({
      actor_id: c.user.id,
      role: c.admin
        ? "admin"
        : c.teacher
          ? "teacher"
          : c.profile?.status || "none",
      profile: c.profile,
      teachers,
      students,
      bindings,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  if (!sameRequestOrigin(req)) return json({ error: "無效來源" }, 403);
  try {
    const c = await counselor(req);
    if (!c) return json({ error: "請先登入" }, 401);
    const d = z
      .object({ name: z.string().trim().min(1).max(100) })
      .strict()
      .safeParse(await body(req));
    if (!d.success) return json({ error: "請填寫教師姓名" }, 400);
    await rows(req, t.teachers, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: c.user.id,
        email: c.user.email,
        name: d.data.name,
      }),
    });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
export async function PATCH(req: Request) {
  if (!sameRequestOrigin(req)) return json({ error: "無效來源" }, 403);
  try {
    const c = await counselor(req);
    if (!c) return json({ error: "請先登入" }, 401);
    if (!c.admin) return json({ error: "僅管理員可核准教師或指派師生" }, 403);
    const raw = await body(req);
    if (raw.action === "review") {
      const d = z
        .object({
          action: z.literal("review"),
          teacher_id: uuid,
          status: z.enum(["approved", "pending", "rejected"]),
        })
        .strict()
        .safeParse(raw);
      if (!d.success) return json({ error: "資料格式不正確" }, 400);
      const r = await rows(
        req,
        t.teachers + "?user_id=eq." + d.data.teacher_id,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ status: d.data.status }),
        },
      );
      return r.length
        ? json({ ok: true })
        : json({ error: "找不到教師申請" }, 404);
    }
    const d = z
      .object({
        action: z.literal("bind"),
        student_id: uuid,
        teacher_id: uuid,
        active: z.boolean(),
      })
      .strict()
      .safeParse(raw);
    if (!d.success) return json({ error: "師生指派資料不正確" }, 400);
    const pair =
      "student_id=eq." +
      d.data.student_id +
      "&teacher_id=eq." +
      d.data.teacher_id;
    const old = await rows(req, t.bindings + "?select=student_id&" + pair);
    if (!old.length && !d.data.active)
      return json({ error: "尚未建立指派" }, 404);
    const r = await rows(
      req,
      old.length ? t.bindings + "?" + pair : t.bindings,
      {
        method: old.length ? "PATCH" : "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(
          old.length
            ? { active: d.data.active }
            : {
                student_id: d.data.student_id,
                teacher_id: d.data.teacher_id,
                created_by: c.user.id,
              },
        ),
      },
    );
    return r.length ? json({ ok: true }) : json({ error: "找不到指派" }, 404);
  } catch (e) {
    return failure(e);
  }
}
