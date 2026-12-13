import {rest,user} from '@/lib/database';
import {json,failure,rows} from '@/lib/counseling-server';
import type {BlythRoster,CourseObservation,ProgressArchive} from '@/lib/blyth-progress';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{
 const actor=await user(req);if(!actor?.email_confirmed_at||actor.is_anonymous)return json({error:'請先登入並驗證信箱'},401);
 const u=new URL(req.url),guidance=u.searchParams.get('guidance_id'),source=u.searchParams.get('source_id'),account=u.searchParams.get('account_id');
 if(!guidance&&!source){
  if(account&&!/^[0-9a-f-]{36}$/i.test(account))return json({error:'無效學生帳號'},400);
  const r=await rest(req,'rpc/blyth_progress_for_account',{method:'POST',body:JSON.stringify({account_id:account||actor.id})});
  if(!r.ok)return json({error:'無法查看此學生課程'},r.status===403?403:503);
  return json(await r.json() as ProgressArchive);
 }
 if((guidance&&guidance.length>100)||(source&&source.length>150))return json({error:'無效學生識別'},400);
 const roster=await rows<BlythRoster>(req,'guidance_blyth_roster?select=*&'+(source?'source_id=eq.'+encodeURIComponent(source):'guidance_id=eq.'+encodeURIComponent(guidance!)));
 if(!roster.length)return json({roster:null,observations:[]});
 const observations:CourseObservation[]=[];
 for(let offset=0;offset<100000;offset+=1000){const page=await rows<CourseObservation>(req,'guidance_blyth_observations?select=id,course_key,snapshot,source_time,data&source_id=eq.'+encodeURIComponent(roster[0].source_id)+'&order=snapshot,source_time&limit=1000&offset='+offset);observations.push(...page);if(page.length<1000)break;}
 return json({roster:roster[0],observations});
}catch(e){return failure(e);}}
