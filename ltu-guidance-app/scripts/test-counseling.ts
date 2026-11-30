import { test } from "node:test";
import assert from "node:assert/strict";
import { feedbackInput, replyInput } from "../lib/counseling.ts";
test("批註必須帶入合法目標及檔案版本，不接受偽造作者欄位", () => {
  const base = {
    target_kind: "writing",
    target_id: "doc",
    student_version: 3,
    quote: "",
    body: "請補充個人行動",
  };
  assert.ok(feedbackInput.safeParse(base).success);
  assert.equal(
    feedbackInput.safeParse({ ...base, teacher_id: "someone" }).success,
    false,
  );
  assert.equal(
    feedbackInput.safeParse({ ...base, student_version: 0 }).success,
    false,
  );
  assert.equal(
    feedbackInput.safeParse({ ...base, body: "x".repeat(4001) }).success,
    false,
  );
});
test("學生回覆只接受批註編號與內容，不接受冒用學生身分", () => {
  const r = {
    feedback_id: "11111111-1111-4111-8111-111111111111",
    body: "已修改",
  };
  assert.ok(replyInput.safeParse(r).success);
  assert.equal(
    replyInput.safeParse({ ...r, student_id: "other" }).success,
    false,
  );
  assert.equal(replyInput.safeParse({ ...r, body: " " }).success, false);
});
