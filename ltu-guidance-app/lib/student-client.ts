"use client";
import { createClient } from "@supabase/supabase-js";
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://amaslsruxvgwpruykhmp.supabase.co";
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV";
export const studentVerificationRedirect = "https://students.ossdtw.com/student/verified";
// A separate in-memory client consumes the verification link, then signs out.
// It never opens a workspace or persists the link's credentials.
export function studentVerificationClient() {
  return createClient(url, key, { auth: {
    storageKey: "ltu-student-email-verification-v1",
    persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
  } });
}
let client: ReturnType<typeof createClient> | undefined;
export function studentAuth() {
  return (client ??= createClient(url, key, {
    auth: {
      storageKey: "ltu-student-preview-auth-v1",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }));
}
export async function portalFetch(path: string, init: RequestInit = {}) {
  const {
    data: { session },
    error,
  } = await studentAuth().auth.getSession();
  if (error || !session) throw Error("請重新登入。");
  return fetch(path, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
  });
}

export function studentFetch(init: RequestInit = {}) {
  return portalFetch("/api/student/workspace", init);
}
