"use client";
import {useEffect,useState} from "react";
import {apiFetch} from "@/lib/supabase-client";
import {Button} from "@/components/ui/button";
import CounselingPortal from "./counseling-portal";
type Link={guidance_id:string;student_id:string;linked_at:string};
type Account={user_id:string;name:string;version:number};
type Index={admin:boolean;links:Link[];students:Account[]};
export default function LinkedStudentPanel({guidanceId,name}:{guidanceId:string;name:string}) {
 const [index,setIndex]=useState<Index|null>(null),[candidate,setCandidate]=useState(""),[confirmed,setConfirmed]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false),[reload,setReload]=useState(0);
 useEffect(()=>{let alive=true;apiFetch('/api/student-links').then(async r=>{const d=await r.json() as Index & {error?:string};if(!r.ok)throw Error(d.error);if(alive)setIndex(d);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[guidanceId,reload]);
 const link=index?.links.find(l=>l.guidance_id===guidanceId);
 const account=index?.students.find(s=>s.user_id===link?.student_id);
 async function change(remove:boolean){if(!confirmed)return;setBusy(true);setError("");try{const r=await apiFetch('/api/student-links',{method:remove?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guidance_id:guidanceId,student_id:remove?link?.student_id:candidate,identity_confirmed:true})});const d=await r.json() as {error?:string};if(!r.ok)throw Error(d.error);setConfirmed(false);setCandidate("");setReload(n=>n+1);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <section className="panel" aria-label="學生帳號與舊檔案連結"><h2>學生自主申請檔案</h2><p>學生填寫、ChatGPT 成果與老師批註直接讀取同一份雲端內容，無須重複匯入。下方教師既有紀錄會保留。</p>{error&&<p role="alert">{error}</p>}
 {!index&&!error&&<p>正在核對學生帳號連結…</p>}
 {link?<><p><strong>已連結：{account?.name||'學生本人'}</strong> · 帳號識別 {link.student_id.slice(-8)}</p><CounselingPortal key={link.student_id} embedded studentId={link.student_id} compact />{index?.admin&&<details><summary>管理員更正帳號對應</summary><p>解除只移除對應，不刪除學生或老師的任何內容。</p><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>我已核對身分，確認解除這一組對應</label><Button disabled={!confirmed||busy} variant="outline" onClick={()=>change(true)}>解除檔案連結</Button></details>}</>:index&&<><p>此檔案尚無可存取的學生帳號連結。學生先註冊、完成信箱驗證並儲存個人檔案，再由管理員核對身分。</p>{index.admin&&<><label>選擇已儲存的學生帳號<select value={candidate} onChange={e=>{setCandidate(e.target.value);setConfirmed(false);}}><option value="">請選擇本人帳號</option>{index.students.filter(s=>!index.links.some(l=>l.student_id===s.user_id)).map(s=><option key={s.user_id} value={s.user_id}>{s.name||'未填姓名'} · {s.user_id.slice(-8)}</option>)}</select></label><p>請核對「{name}」與選取帳號的本人身分；不可只憑姓名相同連結。需要查看背景可先到「學生雲端檔案與批註」。</p><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>我已向學生核對本人帳號，確認這是同一位學生</label><Button disabled={!candidate||!confirmed||busy} onClick={()=>change(false)}>確認連結學生帳號</Button></>}</>}
 </section>;
}
