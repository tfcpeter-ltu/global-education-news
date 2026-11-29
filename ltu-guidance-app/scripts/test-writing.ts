import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newExperience,
  newTask,
  checkLabels,
  approved,
  readyErrors,
  validateWriting,
  validateWritingTransition,
  type WritingTask,
} from "../lib/writing.ts";
function fixture() {
  const e = newExperience();
  e.title = "研究作業";
  const t = newTask("app-a");
  t.title = "資訊科學申請";
  t.draft = "A real student story";
  t.materialIds = [e.id];
  t.requirement = {
    prompt: "Describe a learning experience",
    source: "https://example.edu/apply",
    checkedAt: "2026-11-30",
    limit: 300,
    unit: "單詞",
    deadline: "",
    zone: "",
    policy: "已核對官方規則，學生自主撰寫",
  };
  t.versions = [
    {
      id: "v1",
      applicationId: t.applicationId,
      documentType: t.type,
      number: 1,
      text: t.draft,
      createdAt: "2026-11-30T00:00:00Z",
      author: "學生",
      summary: "初稿",
      requirement: structuredClone(t.requirement),
      materialSnapshots: [structuredClone(e)],
    },
  ];
  return {
    id: "student-a",
    applications: [{ id: "app-a" }],
    experiences: [e],
    writingTasks: [t],
  };
}
function confirm(t: WritingTask) {
  t.reviews = [
    {
      versionId: "v1",
      reviewer: "老師",
      at: "2026-11-30",
      checks: [...checkLabels],
    },
  ];
  t.studentConfirmation = {
    versionId: "v1",
    at: "2026-11-30",
    recordedBy: "老師",
    method: "面談確認",
  };
}
test("舊學生沒有文書欄位仍可儲存", () =>
  assert.equal(validateWriting({ applications: [] }), null));
test("合法素材與學校文書可儲存", () =>
  assert.equal(validateWriting(fixture()), null));
test("阻擋引用其他學生的申請或素材", () => {
  const s = fixture();
  s.writingTasks[0].applicationId = "other-student";
  assert.match(validateWriting(s) || "", /不屬於/);
  s.writingTasks[0].applicationId = "app-a";
  s.writingTasks[0].materialIds = ["other-material"];
  assert.match(validateWriting(s) || "", /不存在/);
});
test("格式錯誤與重複ID被拒絕", () => {
  const s = fixture();
  s.experiences.push(s.experiences[0]);
  assert.match(validateWriting(s) || "", /重複/);
  assert.ok(validateWriting({ applications: [], experiences: "not array" }));
});
test("老師與學生都確認後才可定稿", () => {
  const t = fixture().writingTasks[0];
  assert.equal(approved(t), false);
  confirm(t);
  assert.equal(approved(t), true);
});
test("修改正文或題目自動使舊確認失效", () => {
  const t = fixture().writingTasks[0];
  confirm(t);
  t.draft += " changed";
  assert.equal(approved(t), false);
  t.draft = t.versions[0].text;
  t.requirement.prompt = "different";
  assert.equal(approved(t), false);
});
test("篇幅超限、缺來源不得通過審閱", () => {
  const s = fixture();
  const t = s.writingTasks[0];
  t.requirement.limit = 1;
  t.requirement.source = "";
  assert.ok(readyErrors(t).includes("篇幅上限"));
  confirm(t);
  assert.match(validateWritingTransition({}, s) || "", /符合要求/);
});
test("歷史稿件不能覆寫", () => {
  const old = fixture();
  const next = structuredClone(old);
  next.writingTasks[0].versions[0].text = "tampered";
  assert.match(validateWritingTransition(old, next) || "", /歷史版本/);
});
test("正常新增版本與素材修改保留快照", () => {
  const old = fixture();
  const next = structuredClone(old);
  next.experiences[0].title = "新標題";
  const t = next.writingTasks[0];
  t.draft = "Second draft";
  t.versions.push({
    ...structuredClone(t.versions[0]),
    id: "v2",
    number: 2,
    text: t.draft,
  });
  assert.equal(validateWritingTransition(old, next), null);
  assert.equal(t.versions[0].materialSnapshots[0].title, "研究作業");
});
test("提交需要雙重確認且不能覆寫", () => {
  const old = fixture();
  confirm(old.writingTasks[0]);
  const next = structuredClone(old);
  next.writingTasks[0].submission = {
    versionId: "v1",
    at: "2026-11-30T10:00",
    by: "老師",
    receipt: "收件編號DEMO",
  };
  assert.equal(validateWritingTransition(old, next), null);
  const changed = structuredClone(next);
  changed.writingTasks[0].draft = "changed";
  assert.match(validateWritingTransition(next, changed) || "", /不可覆寫/);
});
test("無審閱的提交遭拒絕", () => {
  const s = fixture();
  s.writingTasks[0].submission = {
    versionId: "v1",
    at: "2026-11-30",
    by: "老師",
    receipt: "demo",
  };
  assert.match(validateWriting(s) || "", /先完成/);
});
test("文書與審閱紀錄不可靜默刪除", () => {
  const old = fixture();
  assert.match(
    validateWritingTransition(old, { writingTasks: [] }) || "",
    /不可直接移除/,
  );
  confirm(old.writingTasks[0]);
  const next = structuredClone(old);
  next.writingTasks[0].reviews = [];
  assert.match(validateWritingTransition(old, next) || "", /審閱紀錄/);
});

test("更換申請學校或文書類型須重新確認", () => {
  const t = fixture().writingTasks[0];
  confirm(t);
  t.applicationId = "app-b";
  assert.equal(approved(t), false);
  t.applicationId = "app-a";
  t.type = "簡歷 CV";
  assert.equal(approved(t), false);
});

test("版本日期跨UTC午夜時統一為台灣日期", async () => {
  const { formatWritingTime } = await import("../lib/writing-display.ts");
  assert.match(
    formatWritingTime("2026-11-29T19:51:38Z"),
    /2026\/11\/30.*03:51.*台灣時間/,
  );
  assert.match(
    formatWritingTime("2026-11-30T16:01:00Z"),
    /2026\/12\/01.*00:01/,
  );
  assert.equal(formatWritingTime("invalid"), "日期待確認");
});
test("下載文字保留中文與換行並帶UTF8編碼標記", async () => {
  const { writingTextFile } = await import("../lib/writing-display.ts");
  const file = writingTextFile("DEMO:A/稿件.txt", "中文經歷\nSecond line");
  assert.equal(file.name, "DEMO_A_稿件.txt");
  assert.equal(file.blob.type, "text/plain;charset=utf-8");
  const bytes = new Uint8Array(await file.blob.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [239, 187, 191]);
  assert.equal(await file.blob.text(), "中文經歷\nSecond line");
});
