import { redirect } from "next/navigation";

// Existing teacher bookmarks lead to the same workbench and session.
export default function Page() {
  redirect("/");
}
