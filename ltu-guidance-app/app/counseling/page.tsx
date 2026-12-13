import { redirect } from "next/navigation";

// Keep older workbench bookmarks and assigned-student links on the shared entrance.
export default async function Page({searchParams}: {searchParams: Promise<{student?: string}>}) {
  const {student} = await searchParams;
  const studentId = typeof student === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(student) ? student : undefined;
  redirect(studentId ? `/?student=${encodeURIComponent(studentId)}` : "/");
}
