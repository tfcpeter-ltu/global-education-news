import test from "node:test";
import assert from "node:assert/strict";
import { parseSignupCallback } from "../lib/student-verification.ts";

test("只接受完整的註冊回傳，拒絕空連結與缺漏憑證", () => {
  for (const hash of ["", "#type=signup", "#type=signup&access_token=example"]) {
    assert.ok(parseSignupCallback(hash).error);
  }
});
test("重設密碼或其他流程不得被誤報為學生註冊驗證成功", () => {
  assert.ok(parseSignupCallback("#type=recovery&access_token=example&refresh_token=example").error);
});
test("過期或錯誤回傳優先呈現失敗，不接受同時夾帶的登入憑證", () => {
  const result = parseSignupCallback("#error_code=otp_expired&type=signup&access_token=example&refresh_token=example");
  assert.ok(result.error);
  assert.equal(result.credentials, undefined);
});
test("完整註冊回傳只供 SDK 驗證，不接受 next 導向外站", () => {
  const result = parseSignupCallback("#type=signup&access_token=example&refresh_token=example&next=https%3A%2F%2Fexample.com");
  assert.deepEqual(result.credentials, { access_token: "example", refresh_token: "example" });
  assert.equal("next" in result, false);
});
