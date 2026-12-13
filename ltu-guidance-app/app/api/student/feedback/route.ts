import { user } from "@/lib/database";
import {
  rows,
  json,
  failure,
  body,
  previewTables as t,
} from "@/lib/counseling-server";
import { sameRequestOrigin } from "@/lib/request-origin";
import { replyInput } from "@/lib/counseling";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const u = await user(req);
    if (!u?.email_confirmed_at || u.is_anonymous)
      return json({ error: "請先登入" }, 401);
    const [feedback, replies, bindings, teachers] = await Promise.all([
      rows(
        req,
        t.feedback + "?student_id=eq." + u.id + "&order=created_at.desc",
      ),
      rows(req, t.replies + "?student_id=eq." + u.id + "&order=created_at"),
      rows(req, t.bindings + "?student_id=eq." + u.id + "&active=eq.true"),
      rows(req, t.teachers + "?select=user_id,name,status"),
    ]);
    return json({ feedback, replies, bindings, teachers });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  if (!sameRequestOrigin(req)) return json({ error: "無效來源" }, 403);
  try {
    const u = await user(req);
    if (!u?.email_confirmed_at || u.is_anonymous)
      return json({ error: "請先登入" }, 401);
    const d = replyInput.safeParse(await body(req));
    if (!d.success) return json({ error: "回覆內容不正確，限4000字" }, 400);
    await rows(req, t.replies, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(d.data),
    });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
