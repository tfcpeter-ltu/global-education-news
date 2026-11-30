const URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://amaslsruxvgwpruykhmp.supabase.co";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV";
export function token(req: Request) {
  const value = req.headers.get("authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
export async function user(
  req: Request,
): Promise<{
  id: string;
  email?: string;
  email_confirmed_at?: string;
  is_anonymous?: boolean;
} | null> {
  const access = token(req);
  if (!access) return null;
  const r = await fetch(URL + "/auth/v1/user", {
    headers: { apikey: KEY, Authorization: `Bearer ${access}` },
    cache: "no-store",
  });
  return r.ok
    ? ((await r.json()) as {
        id: string;
        email?: string;
        email_confirmed_at?: string;
        is_anonymous?: boolean;
      })
    : null;
}
export async function rest(req: Request, path: string, init: RequestInit = {}) {
  const access = token(req);
  const headers = new Headers(init.headers);
  headers.set("apikey", KEY);
  headers.set("Authorization", `Bearer ${access}`);
  headers.set("Content-Type", "application/json");
  return fetch(URL + "/rest/v1/" + path, {
    ...init,
    headers,
    cache: "no-store",
  });
}
export function runtime() {
  return process.env as Record<string, string>;
}

export async function staff(req: Request, u: { id: string; email?: string }) {
  const admins = [
    "blythacademy.taiwan@gmail.com",
    "tfcpeter@gmail.com",
    "editor.jsti.ltu@gmail.com",
  ];
  if (admins.includes((u.email || "").toLowerCase())) return true;
  const r = await rest(
    req,
    "guidance_teachers?select=user_id,status&user_id=eq." +
      encodeURIComponent(u.id) +
      "&status=eq.approved",
  );
  return r.ok && ((await r.json()) as unknown[]).length === 1;
}
