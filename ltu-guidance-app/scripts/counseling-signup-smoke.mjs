import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
const file = new URL("./.counseling-test-secrets.json", import.meta.url);
if (existsSync(file))
  throw Error("Counseling test fixtures already exist; do not overwrite.");
const users = [];
for (const label of ["c", "d", "e"]) {
  const email = `tfcpeter+ltu-counsel-${label}-20261130@gmail.com`;
  const password =
    (label === "c"
      ? process.env.COUNSELING_QA_PASSWORD
      : label === "e"
        ? process.env.COUNSELING_QA_ADMIN_PASSWORD
        : undefined) || randomBytes(24).toString("base64url") + "Aa1!";
  const c = createClient(
    "https://amaslsruxvgwpruykhmp.supabase.co",
    "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await c.auth.signUp({
    email,
    password,
    options: {
      data: {
        name:
          label === "e" ? "虛構測試管理員E" : `虛構老師${label.toUpperCase()}`,
      },
    },
  });
  if (error) throw Error(error.message);
  users.push({ label, email, password, id: data.user?.id });
  console.log(
    JSON.stringify({
      label,
      registered: !!data.user?.id,
      needsVerification: !data.session,
    }),
  );
}
writeFileSync(file, JSON.stringify(users), { mode: 0o600 });
