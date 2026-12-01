import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { newAiSession, resultDrafts } from '../lib/ai-application.ts';
const base=process.env.ADMISSIONS_TEST_ORIGIN || 'http://127.0.0.1:3201';
const students=JSON.parse(fs.readFileSync(new URL('./.student-test-secrets.json',import.meta.url),'utf8'));
const teacher=JSON.parse(fs.readFileSync(new URL('./.counseling-test-secrets.json',import.meta.url),'utf8'))[0];
const fixtures=[...students,teacher], clients=[],sessions=[];
for(const f of fixtures){const c=createClient('https://amaslsruxvgwpruykhmp.supabase.co','sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV',{auth:{persistSession:false}});clients.push(c);const {data,error}=await c.auth.signInWithPassword({email:f.email,password:f.password});assert(!error);sessions.push(data.session);}
async function req(i,path,method='GET',body){const r=await fetch(base+path,{method,headers:{Origin:base,'Content-Type':'application/json',Authorization:'Bearer '+sessions[i].access_token},signal:AbortSignal.timeout(20000),...(body?{body:JSON.stringify(body)}:{})});return [r.status,await r.json()];}
try {
let [status,data]=await req(0,'/api/student/workspace');assert.equal(status,200);
for(const recipe of ['learning','essay']){
 const existing=data.student.aiSessions.find(x=>x.recipe===recipe&&x.instructions.startsWith('QA-v2:'));
 if(existing)continue;
 const a=newAiSession(recipe,data.student,data.student.applications[0].id);a.instructions='QA-v2: '+a.instructions;a.coachingStage='draft';a.settings={degree:'大學本科',major:'資訊科學',documents:[recipe==='learning'?'LEARNING':'ESSAY'],length:100,unit:'中文字元',language:'繁體中文',outlineOnly:false,essay:'虛構驗收題：描述學習與反思，非正式校方題目。',focus:'',recommender:'',template:'',voiceSample:'我先確認資料是否完整。',schoolFacts:'驗收用資料，待查證。',evidenceNotes:'整理30份回覆，製作圖表。'};
 a.result='虛構功能測試：我整理30份問卷並製作圖表，發現樣本限制，學會先檢查資料再下結論。';assert(a.result.length<=100);
 data.student.aiSessions.push(a);const drafts=resultDrafts(a);for(const t of drafts){t.title='虛構功能驗收｜'+t.type;t.outline='僅測試回存，非AI實際生成成果。';}data.student.writingTasks.push(...drafts);
}
[status]=await req(0,'/api/student/workspace','PUT',{student:data.student,version:data.version});assert.equal(status,200);console.log('PASS new learning/essay settings and <=100-char drafts saved');
[,data]=await req(0,'/api/student/workspace');for(const type of ['動機信','學習歷程','命題文書'])assert(data.student.writingTasks.some(x=>x.type===type));console.log('PASS reload all new document types');
let result=await req(2,'/api/counseling/student/'+data.student.id);assert.equal(result[0],200);assert(result[1].student.writingTasks.some(x=>x.type==='學習歷程'));console.log('PASS assigned teacher reads learning portfolio');
result=await req(1,'/api/counseling/student/'+data.student.id);assert.equal(result[0],403);console.log('PASS other student still denied');
} finally {for(const c of clients)await c.auth.signOut({scope:'local'});}
