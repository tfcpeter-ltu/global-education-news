import { z } from "zod";
import { counselor, rows, json, failure, body } from "@/lib/counseling-server";
import { sameRequestOrigin } from "@/lib/request-origin";
const table = "guidance_student_account_links";
const input = z.object({guidance_id:z.string().min(1).max(100),student_id:z.string().uuid(),identity_confirmed:z.literal(true)}).strict();
export const dynamic = "force-dynamic";
export async function GET(req:Request) {
  try {
    const c=await counselor(req);
    if(!c)return json({error:"請先登入"},401);
    if(!c.admin&&!c.teacher)return json({error:"僅限核准老師與管理員"},403);
    const [links,students]=await Promise.all([
      rows(req,table+"?select=guidance_id,student_id,linked_at"),
      rows(req,"ltu_student_preview_accounts?select=user_id,name:data->>name,version&order=updated_at.desc"),
    ]);
    return json({admin:c.admin,links,students});
  }catch(e){return failure(e);}
}
async function change(req:Request,remove:boolean) {
  if(!sameRequestOrigin(req))return json({error:"無效請求來源"},403);
  try {
    const c=await counselor(req);
    if(!c)return json({error:"請先登入"},401);
    if(!c.admin)return json({error:"只有管理員能確認學生帳號對應"},403);
    const parsed=input.safeParse(await body(req));
    if(!parsed.success)return json({error:"請核對學生身分並明確確認連結"},400);
    const {guidance_id,student_id}=parsed.data;
    const query="?guidance_id=eq."+encodeURIComponent(guidance_id)+"&student_id=eq."+student_id;
    const result=await rows(req,remove?table+query:table,{
      method:remove?"DELETE":"POST",headers:{Prefer:"return=representation"},
      ...(!remove?{body:JSON.stringify({guidance_id,student_id})}:{}),
    });
    return result.length?json({ok:true}):json({error:"對應已更新，請重新載入"},409);
  }catch(e){return failure(e);}
}
export const POST=(req:Request)=>change(req,false);
export const DELETE=(req:Request)=>change(req,true);
