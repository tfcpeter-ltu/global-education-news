"use client";
import {useEffect,useState} from "react";
import {apiFetch} from "@/lib/supabase-client";
import {Button} from "@/components/ui/button";
type Inbox={links:{student_id:string}[];students:{user_id:string;name:string;version:number}[]};
export default function CloudStudentInbox({onOpen}:{onOpen:(id:string)=>void}) {
 const [data,setData]=useState<Inbox|null>(null),[error,setError]=useState(""),[revision,setRevision]=useState(0);
 useEffect(()=>{let alive=true;apiFetch('/api/student-links').then(async r=>{const d=await r.json() as Inbox&{error?:string};if(!r.ok)throw Error(d.error);if(alive){setData(d);setError("");}}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[revision]);
 const pending=data?.students.filter(s=>!data.links.some(l=>l.student_id===s.user_id))||[];
 return <section className="panel"><div className="section-head"><div><h2>學生自主申請收件區</h2><p>學生儲存後直接出現在這裡；管理員核對並連結舊檔案後，從原學生頁查看，避免重複建檔。</p></div><Button variant="outline" onClick={()=>setRevision(n=>n+1)}>更新學生自填檔案</Button></div>{error?<p role="alert">{error}</p>:!data?<p>正在讀取學生自填檔案…</p>:!pending.length?<p>目前沒有尚待連結的學生自填檔案。學生本人登入並按「儲存到 LTU 雲端」後即可查看。</p>:<div className="ai-actions">{pending.map(s=><Button key={s.user_id} variant="outline" onClick={()=>onOpen(s.user_id)}>{s.name||'未填姓名'} · 第{s.version}版 · {s.user_id.slice(-8)}</Button>)}</div>}</section>;
}
