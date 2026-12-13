import type {BlythRoster} from '@/lib/blyth-progress';
import {classifiedBlythRoster} from '@/lib/blyth-graduation';
import {z} from 'zod';import {user,staff,rest} from '@/lib/database';
import {counselor,json,failure,rows,body} from '@/lib/counseling-server';import {sameRequestOrigin} from '@/lib/request-origin';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{const u=await user(req);if(!u)return json({error:'請先登入'},401);if(!await staff(req,u))return json({error:'僅限已核准的升學輔導老師'},403);
 const [roster,receipts,c]=await Promise.all([rows<BlythRoster>(req,'guidance_blyth_roster?select=*&order=updated_at.desc&limit=2000'),rows(req,'guidance_blyth_receipts?select=snapshot,student_count,observation_count,received_at&order=received_at.desc&limit=1'),counselor(req)]);
 return json({roster:classifiedBlythRoster(roster),lastSync:receipts[0]||null,admin:!!c?.admin});}catch(e){return failure(e);}}
const input=z.object({action:z.enum(['link','prepare','candidate']),source_ids:z.array(z.string().min(1).max(150)).max(250).default([]),guidance_ids:z.array(z.string().min(1).max(100)).max(250).default([]),target_guidance:z.string().min(1).max(100).nullable().default(null),identity_confirmed:z.literal(true)}).strict();
export async function POST(req:Request){if(!sameRequestOrigin(req))return json({error:'無效來源'},403);try{const c=await counselor(req);if(!c)return json({error:'請先登入'},401);if(!c.admin)return json({error:'只有管理員能連結學生及調整升學區'},403);
 const d=input.safeParse(await body(req));if(!d.success)return json({error:'請勾選學生並確認本人及升學意向'},400);
 const r=await rest(req,'rpc/manage_blyth_guidance',{method:'POST',body:JSON.stringify(d.data)});if(!r.ok)return json({error:'學生對應或名單已變更，請重新載入並核對；未覆寫其他紀錄。'},r.status===403?403:409);return json(await r.json());
}catch(e){return failure(e);}}
