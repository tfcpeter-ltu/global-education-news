import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
const url = "https://amaslsruxvgwpruykhmp.supabase.co";
const key = "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV";
if (existsSync(new URL("./.student-test-secrets.json", import.meta.url)))
  throw Error("Fixture credentials already exist; do not overwrite.");
const users = [];
for (const suffix of ["a", "b"]) {
  const auth = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = `tfcpeter+ltu-student-${suffix}-20261130@gmail.com`;
  const password = randomBytes(24).toString("base64url") + "aA1!";
  const { data, error } = await auth.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: `虛構學生${suffix.toUpperCase()}`,
        requested_role: "guidance_student",
      },
    },
  });
  users.push({ email, password, id: data.user?.id, session: data.session });
  console.log(
    JSON.stringify({
      label: suffix,
      signup: !error,
      error: error?.message,
      emailConfirmationRequired: !data.session,
      userCreated: !!data.user?.id,
    }),
  );
  if (error) break;
}
writeFileSync(
  new URL("./.student-test-secrets.json", import.meta.url),
  JSON.stringify(users),
  { mode: 0o600 },
);
