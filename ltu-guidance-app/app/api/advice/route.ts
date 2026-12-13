import { user } from "@/lib/database";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (!(await user(req)))
    return Response.json({ error: "請先登入" }, { status: 401 });
  return Response.json(
    {
      error:
        "此版本使用學生自己的ChatGPT。請到AI申請工作台準備提示詞，不使用LTU的AI API額度。",
    },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
