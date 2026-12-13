import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { newExperience } from "../lib/writing.ts";
const base = process.env.COUNSELING_TEST_ORIGIN || "http://127.0.0.1:3195";
const url = "https://amaslsruxvgwpruykhmp.supabase.co",
  key = "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV";
const fixtures = [
  ...JSON.parse(
    readFileSync(
      new URL("./.student-test-secrets.json", import.meta.url),
      "utf8",
    ),
  ),
  ...JSON.parse(
    readFileSync(
      new URL("./.counseling-test-secrets.json", import.meta.url),
      "utf8",
    ),
  ),
];
const clients = fixtures.map(() =>
    createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  ),
  sessions = [];
let checks = 0;
function ok(name, value) {
  assert.ok(value, name);
  checks++;
  console.log("PASS " + name);
}
async function req(i, path, method = "GET", body) {
  const r = await fetch(base + path, {
    method,
    signal: AbortSignal.timeout(20000),
    headers: {
      Origin: base,
      "Content-Type": "application/json",
      ...(i === null
        ? {}
        : { Authorization: `Bearer ${sessions[i].access_token}` }),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (r.status >= 500)
    console.log(JSON.stringify({ path, status: r.status, error: data.error }));
  return { status: r.status, data };
}
for (let i = 0; i < 5; i++) {
  const { data, error } = await clients[i].auth.signInWithPassword({
    email: fixtures[i].email,
    password: fixtures[i].password,
  });
  ok("fixture " + i + " verified login", !error && !!data.session);
  sessions.push(data.session);
}
const [a, b, c, d, e] = sessions.map((s) => s.user.id);
const api = "/api/counseling";
ok("anonymous counseling rejected", (await req(null, api)).status === 401);
ok("preview test admin recognized", (await req(4, api)).data.role === "admin");
for (const i of [2, 3]) {
  const state = await req(i, api);
  if (!state.data.profile) {
    ok(
      "teacher can request pending qualification",
      (await req(i, api, "POST", { name: i === 2 ? "虛構老師C" : "虛構老師D" }))
        .status === 200,
    );
  }
  ok(
    "admin approves teacher",
    (
      await req(4, api, "PATCH", {
        action: "review",
        teacher_id: sessions[i].user.id,
        status: "approved",
      })
    ).status === 200,
  );
}
ok(
  "student cannot approve teacher",
  (
    await req(0, api, "PATCH", {
      action: "review",
      teacher_id: c,
      status: "approved",
    })
  ).status === 403,
);
const own = await req(0, "/api/student/workspace");
const work = own.data.student;
if (!work.experiences.some((x) => x.id === "qa-counsel-experience")) {
  const exp = newExperience();
  exp.id = "qa-counsel-experience";
  exp.title = "虛構校園問卷";
  exp.actions = "整理30份回覆並製作圖表";
  exp.outcome = "完成虛構專題";
  work.experiences.push(exp);
  ok(
    "student prepares experience for review",
    (
      await req(0, "/api/student/workspace", "PUT", {
        student: work,
        version: own.data.version,
      })
    ).status === 200,
  );
}
const bind = (teacher, active) =>
  req(4, api, "PATCH", {
    action: "bind",
    student_id: a,
    teacher_id: teacher,
    active,
  });
const initial = await req(4, api);
for (const teacher of [c, d])
  if (
    initial.data.bindings.some(
      (x) => x.student_id === a && x.teacher_id === teacher && x.active,
    )
  )
    await bind(teacher, false);
ok(
  "approved but unassigned teacher cannot read student",
  (await req(2, api + "/student/" + a)).status === 404,
);
ok(
  "student cannot self-assign teacher",
  (
    await req(0, api, "PATCH", {
      action: "bind",
      student_id: a,
      teacher_id: c,
      active: true,
    })
  ).status === 403,
);
ok("admin binds student A to teacher C", (await bind(c, true)).status === 200);
const page = await req(2, api + "/student/" + a);
ok(
  "assigned teacher reads experiences and essays",
  page.status === 200 &&
    page.data.student.experiences.length > 0 &&
    page.data.student.writingTasks.length > 0,
);
ok(
  "unassigned teacher D denied by API",
  (await req(3, api + "/student/" + a)).status === 404,
);
const { data: outside } = await clients[3]
  .from("ltu_student_preview_accounts")
  .select("user_id")
  .eq("user_id", a);
ok("unassigned teacher D denied by direct database", outside.length === 0);
const { data: rewrite, error: rwError } = await clients[2]
  .from("ltu_student_preview_accounts")
  .update({ data: { ...page.data.student, name: "unauthorized" } })
  .eq("user_id", a)
  .select();
ok(
  "teacher cannot overwrite student source data",
  !rwError && rewrite.length === 0,
);
const doc = page.data.student.writingTasks[0];
const note = {
  target_kind: "writing",
  target_id: doc.id,
  student_version: page.data.version,
  quote: "整理30份回覆",
  body: "請補一句說明你如何整理回覆，保留學生自己的語氣。",
};
ok(
  "teacher C posts essay annotation",
  (await req(2, api + "/student/" + a, "POST", note)).status === 200,
);
ok(
  "teacher C posts experience annotation",
  (
    await req(2, api + "/student/" + a, "POST", {
      ...note,
      target_kind: "experience",
      target_id: "qa-counsel-experience",
      quote: "整理30份回覆",
      body: "請補充個人行動與檢查方法。",
    })
  ).status === 200,
);
ok(
  "teacher D cannot annotate unassigned student",
  (await req(3, api + "/student/" + a, "POST", note)).status === 403,
);
const feedback = await req(0, "/api/student/feedback");
ok(
  "student A can read own teacher feedback",
  feedback.data.feedback.some(
    (f) => f.teacher_id === c && f.target_kind === "writing",
  ),
);
const root = feedback.data.feedback.find(
  (f) => f.teacher_id === c && f.target_kind === "writing",
);
ok(
  "student B sees no A feedback",
  !(await req(1, "/api/student/feedback")).data.feedback.some(
    (f) => f.student_id === a,
  ),
);
ok(
  "student B cannot reply to A feedback",
  (
    await req(1, "/api/student/feedback", "POST", {
      feedback_id: root.id,
      body: "冒用回覆",
    })
  ).status === 403,
);
ok(
  "student A replies to annotation",
  (
    await req(0, "/api/student/feedback", "POST", {
      feedback_id: root.id,
      body: "我會補充整理步驟，並重新儲存文書。",
    })
  ).status === 200,
);
const loaded = await req(0, "/api/student/workspace");
loaded.data.student.writingTasks[0].draft =
  "我參與校園問卷，整理30份回覆並製作圖表，逐項檢查回覆是否完整。這讓我希望進一步學習資訊科學。";
ok(
  "revised test essay remains within 100 chars",
  Array.from(loaded.data.student.writingTasks[0].draft).length <= 100,
);
ok(
  "student saves revised essay",
  (
    await req(0, "/api/student/workspace", "PUT", {
      student: loaded.data.student,
      version: loaded.data.version,
    })
  ).status === 200,
);
const fresh = await req(2, api + "/student/" + a);
ok(
  "teacher sees student revision and reply",
  fresh.data.replies.some((r) => r.feedback_id === root.id) &&
    fresh.data.student.writingTasks[0].draft.includes("逐項檢查"),
);
ok(
  "original feedback snapshot preserved",
  fresh.data.feedback.find((f) => f.id === root.id).target_snapshot ===
    doc.draft,
);
ok(
  "stale annotation rejected",
  (await req(2, api + "/student/" + a, "POST", note)).status === 409,
);
ok("admin revokes teacher C", (await bind(c, false)).status === 200);
ok(
  "revocation blocks existing teacher session immediately",
  (await req(2, api + "/student/" + a)).status === 404,
);
const { data: revoked } = await clients[2]
  .from("ltu_preview_feedback")
  .select("id")
  .eq("student_id", a);
ok("revoked teacher cannot query feedback directly", revoked.length === 0);
ok(
  "revoked teacher cannot post",
  (
    await req(2, api + "/student/" + a, "POST", {
      ...note,
      student_version: fresh.data.version,
    })
  ).status === 403,
);
ok("admin reassigns to teacher D", (await bind(d, true)).status === 200);
ok(
  "new teacher D sees counseling history",
  (await req(3, api + "/student/" + a)).data.feedback.length >= 2,
);
await bind(d, false);
await bind(c, true);
const { error: adminInsert } = await clients[0]
  .from("ltu_preview_admins")
  .insert({ user_id: a });
ok("student cannot promote to preview admin", !!adminInsert);
const { error: editFeedback } = await clients[0]
  .from("ltu_preview_feedback")
  .update({ body: "altered" })
  .eq("id", root.id);
ok("student cannot overwrite teacher annotation", !!editFeedback);
const { data: peer } = await clients[1]
  .from("ltu_student_preview_accounts")
  .select("user_id")
  .eq("user_id", a);
ok("student B still cannot read A", peer.length === 0);
for (const client of clients) await client.auth.signOut({ scope: "local" });
console.log(JSON.stringify({ checks, result: "PASS", origin: base }));
