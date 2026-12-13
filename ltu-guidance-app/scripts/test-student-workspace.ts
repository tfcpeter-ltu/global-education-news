import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankWorkspace,
  studentWorkspaceSchema,
  studentWorkspaceError,
} from "../lib/student-workspace.ts";
import { newExperience, newTask } from "../lib/writing.ts";
const a = "11111111-1111-4111-8111-111111111111",
  b = "22222222-2222-4222-8222-222222222222";
test("學生空白檔案不包含既有正式學生或私密老師內容", () => {
  const s = blankWorkspace(a);
  assert.ok(studentWorkspaceSchema.safeParse(s).success);
  assert.equal(studentWorkspaceError(a, s), null);
  assert.deepEqual(s.applications, []);
  assert.deepEqual(s.aiSessions, []);
});
test("學生不能變更檔案擁有者或塞入未知欄位", () => {
  const s = blankWorkspace(a);
  assert.ok(studentWorkspaceError(b, s));
  assert.equal(
    studentWorkspaceSchema.safeParse({ ...s, user_id: b }).success,
    false,
  );
});
test("學生不能建立老師核實、審閱或送件紀錄", () => {
  const s = blankWorkspace(a);
  const e = newExperience();
  e.verification = "附件已核對";
  s.experiences = [e];
  assert.ok(studentWorkspaceError(a, s));
  s.experiences = [];
  const t = newTask();
  t.reviews = [
    { versionId: "v1", reviewer: "冒充老師", at: "2026-11-30", checks: [] },
  ];
  s.writingTasks = [t];
  assert.ok(studentWorkspaceError(a, s));
});
test("資料長度及跨申請引用受到限制", () => {
  const s = blankWorkspace(a);
  s.name = "x".repeat(101);
  assert.equal(studentWorkspaceSchema.safeParse(s).success, false);
  s.name = "學生A";
  s.applications = [
    { id: "app", university: "候選", program: "CS" },
    { id: "app", university: "重複", program: "CS" },
  ];
  assert.ok(studentWorkspaceError(a, s));
});

import { sameRequestOrigin } from "../lib/request-origin.ts";
test("來源檢查適用代理網域且拒絕外站或缺少來源", () => {
  const request = (origin?: string) =>
    new Request("http://internal:3000/api/student/workspace", {
      headers: { host: "preview.example.com", ...(origin ? { origin } : {}) },
    });
  assert.equal(sameRequestOrigin(request("https://preview.example.com")), true);
  assert.equal(sameRequestOrigin(request("https://attacker.example")), false);
  assert.equal(sameRequestOrigin(request()), false);
});
