'use client';
import {useEffect,useState} from 'react';import {apiFetch} from '@/lib/supabase-client';import {studentAuth,portalFetch} from '@/lib/student-client';
import {summarizeCourses,type ProgressArchive} from '@/lib/blyth-progress';import {Button} from '@/components/ui/button';
const statusNames:Record<string,string>={unconfirmed:'待確認',in_progress:'在修',completed:'已確認完成',withdrawn:'已確認退課'};
const date=(v:string)=>/^\d{12}$/.test(v)?`${v.slice(0,4)}/${v.slice(4,6)}/${v.slice(6,8)} ${v.slice(8,10)}:${v.slice(10,12)}（來源檔名時間）`:v;
export default function SyncedCourseRecords({guidanceId,sourceId,accountId,studentMode=false}:{guidanceId?:string;sourceId?:string;accountId?:string;studentMode?:boolean}){
 const [data,setData]=useState<ProgressArchive|null>(null),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let alive=true;setData(null);setError('');const query=guidanceId?'?guidance_id='+encodeURIComponent(guidanceId):sourceId?'?source_id='+encodeURIComponent(sourceId):accountId?'?account_id='+accountId:'';
 const request=studentMode?portalFetch:apiFetch;
 const identity=studentAuth().auth.getSession().then(r=>r.data.session?.user.id);
 identity.then(async actor=>{const r=await request('/api/blyth-progress'+query),d=await r.json() as ProgressArchive&{error?:string};if(!r.ok)throw Error(d.error);if(alive&&(await studentAuth().auth.getSession()).data.session?.user.id===actor)setData(d);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};
 },[guidanceId,sourceId,accountId,studentMode,refresh]);
 const courses=summarizeCourses(data?.observations||[]);
 return <section className="panel synced-course-records"><div className="section-head"><div><h2>OSSD 同步修課履歷與成績</h2><p>與布萊斯學生進度管理連結；歷次紀錄持續保留，平台不再顯示的課程不會刪除。完成比例依作業與測驗提交數計算，並非學分或正式結業認定。</p></div><Button variant="outline" onClick={()=>setRefresh(n=>n+1)}>更新課程紀錄</Button></div>
 {error?<p role="alert">{error}</p>:!data?<p>正在讀取永久課程紀錄…</p>:!data.roster?<p>尚未連結布萊斯名冊。請由管理員在候選名單核對學生身分後連結；既有手動填寫紀錄仍保留。</p>:<><p>來源學生：{data.roster.profile.name} · {data.roster.profile.grade} · 最近同步：{new Date(data.roster.updated_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})}（台灣時間）</p>{!courses.length&&<p>已有學生名冊，尚無課程分數或進度紀錄。</p>}{courses.map(c=><article className="app-section" key={c.key}><h3>{c.latest.data.title}</h3><p><strong>{statusNames[c.latest.data.status]||'待確認'}</strong> · {c.latest.data.present?'最近來源仍列出':'最近來源未列出，歷史保留'}{c.latest.data.needsReview?' · 同名課程重複，請核對':''}</p><div className="form-grid"><div><b>已提交完成比例</b><p>{c.progress===null?'未提供':c.progress.toFixed(1)+'%'}{c.progressAsOf&&<small> · {date(c.progressAsOf)}</small>}</p></div><div><b>最近已評分項目加權成績（非正式結業分數）</b><p>{c.score===null?'尚無分數':c.score.toFixed(1)+'%'}{c.scoreAsOf&&<small> · {date(c.scoreAsOf)}</small>}</p></div></div>{c.latest.data.statusNote&&<p>確認依據：{c.latest.data.statusNote}</p>}<details><summary>歷次分數與進度（{c.history.length}筆觀測）</summary>{c.history.map(h=><section key={h.id}><h4>{date(h.snapshot)}</h4><p>完成比例：{h.data.progress===null?'未提供':h.data.progress.toFixed(1)+'%'} · 加權成績：{h.data.score===null?'未提供':h.data.score+'%'}</p>{h.data.assessments.map((a,i)=><p key={a.title+i}>{a.title}：{a.score===null?a.raw||'未評分':a.score+'%'}{a.weight!==null&&a.weight!==undefined?' · 權重 '+a.weight+'%':''}</p>)}</section>)}</details></article>)}</>}
 </section>;
}
