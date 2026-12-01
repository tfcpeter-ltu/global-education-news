export const studentVerificationSignal = "ltu-student-email-verified-v1";

export function parseSignupCallback(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (params.has("error") || params.has("error_code")) {
    return { error: "驗證連結已失效或過期。請回到學生登入頁重寄驗證信，並使用最新一封。" };
  }
  if (params.get("type") !== "signup" || !params.get("access_token") || !params.get("refresh_token")) {
    return { error: "這不是完整的註冊驗證連結。若已驗證，請直接使用帳號密碼登入。" };
  }
  return { credentials: {
    access_token: params.get("access_token")!,
    refresh_token: params.get("refresh_token")!,
  } };
}
