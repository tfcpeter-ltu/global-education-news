'use client';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {toast} from 'sonner';
import {openAdmissionsSources,parseResume,resumeScaffold,renderCvYaml,structuredResumePrompt} from '@/lib/open-admissions-tools';
import type {AiSession,WritingSettings} from '@/lib/ai-application';

export default function OpenAdmissionsTools({session,consent,onSettings,saveLabel}:{session?:AiSession;consent:boolean;onSettings:(v:WritingSettings)=>void;saveLabel:string}){
 function download(kind:'json'|'yaml'){
  try{const r=parseResume(session?.settings?.resumeData||'');const content=kind==='json'?JSON.stringify(r,null,2):renderCvYaml(r);const u=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=kind==='json'?'resume.json':'academic-cv.yaml';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast.success('履歷欄位格式已通過檢查；請自行核對英文內容與事實。');}catch(e){toast.error((e as Error).message);}
 }
 async function copy(){if(!session||!consent){toast.error('請先在本次任務檢查資料並勾選同意提供給自己的ChatGPT。');return;}try{await navigator.clipboard.writeText(structuredResumePrompt(session.context,session.result));toast.success('已複製履歷結構化提示詞；請貼到自己的ChatGPT。');}catch{toast.error('無法使用剪貼簿，請改用下方手動複製。');}}
 return <details className="panel"><summary>已整合三套開源工具：完整提示詞與履歷匯出</summary><p>全部在 LTU 整理或本機匯出；AI 使用你自己的 ChatGPT，這些功能不會把資料上傳到開源專案網站。</p>
 <div className="form-grid">{openAdmissionsSources.map(s=><section className="app-section" key={s.name}><h3>{s.name}</h3><p>{s.use}</p><a href={s.url} target="_blank" rel="noreferrer">來源與授權：{s.license}</a></section>)}</div>
 <p>五角色協作已融入每份完整提示詞。履歷可用以下流程：複製結構化提示詞 → 在自己的 ChatGPT 產出 JSON → 貼回欄位 → 下載格式檔。先確認英文內容、身分與日期；空白資料不會自動補造。</p>
 {!session?.settings?<p>請先啟動全套流程，或選擇「履歷 Resume／CV」建立任務。</p>:<>
 <Button variant="outline" disabled={!consent} onClick={copy}>複製履歷結構化提示詞</Button>
 <details><summary>查看／手動複製履歷結構化提示詞</summary><Textarea readOnly aria-label="履歷結構化提示詞" rows={8} value={structuredResumePrompt(session.context,session.result)}/></details>
 <label>ChatGPT 貼回的英文履歷 JSON<Textarea rows={10} maxLength={20000} value={session.settings.resumeData||''} onChange={e=>onSettings({...session.settings!,resumeData:e.target.value})} placeholder={resumeScaffold()}/></label>
 <div className="ai-actions"><Button variant="outline" onClick={()=>download('json')}>下載 JSON Resume</Button><Button variant="outline" onClick={()=>download('yaml')}>下載 RenderCV YAML</Button></div>
 <p>貼回內容會隨本次 AI 任務保存；最後仍須按「{saveLabel}」。下載檔不會自動送出大學。YAML 採 JSON 相容語法，可供免費 RenderCV 本機工具排版；LTU 此處提供資料轉換與匯出，未部署 RenderCV 的 PDF 引擎。只填經確認的資料，請勿將聯絡方式或私人證據連結加入不必要欄位。</p>
 </>}
 </details>;
}
