import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { blankWorkspace } from "../lib/student-workspace.ts";
import { newAiSession, resultDrafts } from "../lib/ai-application.ts";
const base = process.env.STUDENT_TEST_ORIGIN || "http://127.0.0.1:3193";
const url = "https://amaslsruxvgwpruykhmp.supabase.co",
  key = "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV";
const fixtures = JSON.parse(
  readFileSync(
    new URL("./.student-test-secrets.json", import.meta.url),
    "utf8",
  ).replace(/^\uFEFF/, ""),
);
const clients = fixtures.map(() =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }),
);
const sessions = [];
let checks = 0;
function ok(label, condition) {
  assert.ok(condition, label);
  checks++;
  console.log("PASS " + label);
}
async function request(i, method = "GET", body) {
  const r = await fetch(base + "/api/student/workspace", {
    method,
    headers: {
      Origin: base,
      "Content-Type": "application/json",
      ...(i === null
        ? {}
        : { Authorization: `Bearer ${sessions[i].access_token}` }),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: r.status, data: await r.json() };
}
for (let i = 0; i < 2; i++) {
  const { data, error } = await clients[i].auth.signInWithPassword({
    email: fixtures[i].email,
    password: fixtures[i].password,
  });
  ok("verified student " + i + " can log in", !error && !!data.session);
  sessions.push(data.session);
}
ok("signed out API blocked", (await request(null)).status === 401);
const a = blankWorkspace(sessions[0].user.id, "虛構學生A"),
  b = blankWorkspace(sessions[1].user.id, "虛構學生B");
a.major = "資訊科學";
a.entryYear = "2027";
a.countries = ["加拿大"];
a.applications = [
  {
    id: "qa-app-waterloo",
    university: "Waterloo（虛構測試候選）",
    program: "Computer Science（待查證）",
  },
];
const ai = newAiSession("ps", a, "qa-app-waterloo");
ai.instructions = "虛構驗收，繁體中文文書不超過100字。";
ai.context = "校園問卷、30份回覆及圖表。";
ai.result =
  "我曾參與校園問卷，獨立整理30份回覆並製作圖表。這段經驗讓我對資料整理與分析產生興趣，也促使我希望進一步學習資訊科學，探索資料應用的可能性。";
ai.settings = {
  degree: "大學本科",
  major: "CS",
  documents: ["PS"],
  length: 100,
  unit: "中文字元",
  language: "繁體中文",
  outlineOnly: false,
  essay: "",
  focus: "",
  recommender: "",
  template: "精簡學術履歷",
};
ai.revisions = [
  {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    instructions: ai.instructions,
    context: ai.context,
    result: ai.result,
    settings: ai.settings,
  },
];
const background = newAiSession("background", a, "");
background.instructions = "虛構背景分析";
background.result = "具備問卷資料整理與圖表經驗；OSSD、英文及預算待確認。";
background.revisions = [
  {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    instructions: background.instructions,
    context: background.context,
    result: background.result,
  },
];
const schools = newAiSession("schools", a, "");
schools.instructions = "虛構選校測試";
schools.result =
  "University of Waterloo為待查證候選，非正式推薦；需核對科系與入學要求。";
schools.revisions = [
  {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    instructions: schools.instructions,
    context: schools.context,
    result: schools.result,
  },
];
a.aiSessions = [background, schools, ai];
a.writingTasks = resultDrafts(ai);
ok(
  "test essay stays within 100 characters",
  Array.from(ai.result).length <= 100,
);
const beforeA = await request(0),
  beforeB = await request(1);
if (beforeA.data.student.writingTasks?.[0])
  a.writingTasks[0].id = beforeA.data.student.writingTasks[0].id;
const sa = await request(0, "PUT", {
  student: a,
  version: beforeA.data.version,
});
const sb = await request(1, "PUT", {
  student: b,
  version: beforeB.data.version,
});
if (sa.status !== 200 || sb.status !== 200)
  console.log(
    JSON.stringify({
      readA: beforeA.status,
      readB: beforeB.status,
      saveA: sa,
      saveB: sb,
    }),
  );
ok("A and B cloud save", sa.status === 200 && sb.status === 200);
const loaded = await request(0);
ok(
  "background, schools and writing results all return from cloud",
  loaded.data.student.aiSessions.length === 3 &&
    loaded.data.student.aiSessions.every((s) => s.revisions.length === 1),
);
ok(
  "cloud round-trip preserves essay, version and school",
  loaded.data.student.writingTasks[0].draft === ai.result &&
    loaded.data.student.applications[0].id === "qa-app-waterloo" &&
    loaded.data.version === sa.data.version,
);
ok(
  "stale write rejected",
  (await request(0, "PUT", { student: a, version: sa.data.version - 1 }))
    .status === 409,
);
ok(
  "A cannot submit B owner ID",
  (await request(0, "PUT", { student: b, version: sa.data.version })).status ===
    403,
);
const forged = structuredClone(a);
forged.writingTasks[0].reviews = [
  {
    versionId: "forged",
    at: new Date().toISOString(),
    reviewer: "forged teacher",
    checks: [],
  },
];
ok(
  "student cannot fake teacher approval",
  (await request(0, "PUT", { student: forged, version: sa.data.version }))
    .status === 403,
);
const staff = await fetch(base + "/api/students", {
  headers: { Authorization: `Bearer ${sessions[0].access_token}` },
});
ok("student blocked from teacher data API", staff.status === 403);
const table = "ltu_student_preview_accounts";
const { data: list, error: listErr } = await clients[1]
  .from(table)
  .select("user_id,data");
ok(
  "B direct DB read shows only B",
  !listErr && list.length === 1 && list[0].user_id === b.id,
);
const { data: cross, error: crossErr } = await clients[1]
  .from(table)
  .select("*")
  .eq("user_id", a.id);
ok("B direct DB read of A returns nothing", !crossErr && cross.length === 0);
const { data: writeOther, error: writeErr } = await clients[1]
  .from(table)
  .update({ data: { ...a, name: "hacked" } })
  .eq("user_id", a.id)
  .select();
ok("B direct DB cannot update A", !writeErr && writeOther.length === 0);
const { error: insertErr } = await clients[1]
  .from(table)
  .insert({ user_id: a.id, data: a });
ok("B cannot insert under A owner", !!insertErr);
const { error: ownerErr } = await clients[1]
  .from(table)
  .update({ user_id: a.id })
  .eq("user_id", b.id);
ok("owner column is not writable", !!ownerErr);
ok(
  "A still unchanged after attack attempts",
  (await request(0)).data.student.name === "虛構學生A",
);
const otherClient = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data: again, error: againErr } =
  await otherClient.auth.signInWithPassword({
    email: fixtures[0].email,
    password: fixtures[0].password,
  });
ok(
  "fresh session can read cloud saved work",
  !againErr &&
    (await otherClient.from(table).select("data").eq("user_id", a.id)).data?.[0]
      ?.data.writingTasks[0].draft === ai.result,
);
const refresh = sessions[1].refresh_token;
await clients[1].auth.signOut({ scope: "local" });
const { error: refreshErr } = await clients[1].auth.refreshSession({
  refresh_token: refresh,
});
ok("logout revokes refresh session", !!refreshErr);
await otherClient.auth.signOut({ scope: "local" });
await clients[0].auth.signOut({ scope: "local" });
console.log(
  JSON.stringify({
    checks,
    result: "PASS",
    origin: base,
    essayCharacters: Array.from(ai.result).length,
  }),
);
