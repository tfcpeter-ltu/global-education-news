(function(root){
'use strict';
const normal=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim().replace(/\s+/g,' ');
function grade(value,q){const v=normal(value);if(!v)return {correct:false,reason:'blank'};if(q.maxWords&&v.split(' ').length>q.maxWords)return {correct:false,reason:'word_limit'};return {correct:q.answers.some(a=>normal(a)===v),reason:'answer'};}
function schedule(note,correct,now=Date.now()){
 const days=[1,3,7,14,30],stage=correct?Math.min((note.stage||0)+1,5):0;
 return {...note,stage,due:now+days[Math.max(0,stage-1)]*86400000,misses:(note.misses||0)+(correct?0:1),checks:[...(note.checks||[]),{correct,at:now}].slice(-30)};
}
function analyse(samples,rate){
 if(!samples?.length||!Number.isFinite(rate)||rate<=0)throw Error('invalid_audio');
 const frame=Math.max(1,Math.round(rate*.02)),levels=[];let peak=0,clipped=0;
 for(let i=0;i<samples.length;i+=frame){let sum=0;const end=Math.min(i+frame,samples.length);for(let j=i;j<end;j++){const v=samples[j];if(!Number.isFinite(v))throw Error('invalid_audio');sum+=v*v;peak=Math.max(peak,Math.abs(v));if(Math.abs(v)>=.99)clipped++}levels.push(Math.sqrt(sum/(end-i)))}
 const sorted=[...levels].sort((a,b)=>a-b),floor=sorted[Math.floor(sorted.length*.2)],threshold=Math.max(.012,Math.min(.06,floor*3));
 const pauses=[];let start=null,active=0;
 levels.forEach((r,i)=>{if(r<threshold){if(start===null)start=i*.02}else{active+=.02;if(start!==null){if(i*.02-start>=.7&&start>0)pauses.push({start:+start.toFixed(2),end:+(i*.02).toFixed(2)});start=null}}});
 const duration=samples.length/rate;
 // Trailing silence is displayed separately; it is not an internal hesitation.
 const trailing=start===null?0:duration-start;
 return {duration:+duration.toFixed(2),active_seconds:+active.toFixed(2),pauses,threshold:+threshold.toFixed(4),peak:+peak.toFixed(3),clipped_ratio:clipped/samples.length,trailing_silence:+trailing.toFixed(2),usable:duration>=10&&active>=3&&peak>=.02&&clipped/samples.length<.05};
}
function wav(samples,rate){
 const outRate=16000,n=Math.floor(samples.length*outRate/rate),bytes=new Uint8Array(44+n*2),v=new DataView(bytes.buffer);
 const text=(off,s)=>{for(let i=0;i<s.length;i++)bytes[off+i]=s.charCodeAt(i)};
 text(0,'RIFF');v.setUint32(4,36+n*2,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,outRate,true);v.setUint32(28,outRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++){const a=Math.floor(i*rate/outRate),b=Math.min(samples.length,Math.max(a+1,Math.floor((i+1)*rate/outRate)));let x=0;for(let j=a;j<b;j++)x+=samples[j];x=Math.max(-1,Math.min(1,x/(b-a)));v.setInt16(44+2*i,x<0?x*32768:x*32767,true)}return bytes;
}
function audit(bank){
 const errors=[],ids=new Set(),questions=new Set();
 for(const section of bank.sections||[]){for(const q of section.questions||[]){if(ids.has(q.id))errors.push('duplicate_id:'+q.id);ids.add(q.id);if(questions.has(normal(q.prompt)))errors.push('duplicate_question:'+q.id);questions.add(normal(q.prompt));if(!q.answers?.length||!q.evidence||!section.text.includes(q.evidence))errors.push('missing_evidence:'+q.id);if(q.answers?.some(a=>!grade(a,q).correct))errors.push('invalid_key:'+q.id);if(!q.explanation)errors.push('missing_explanation:'+q.id)}}
 return {valid:errors.length===0,errors,count:ids.size};
}
function lessonNote(l){const key=l.retry_task+'\n'+l.success_check;let hash=2166136261;for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619)>>>0;return {id:'ai-lesson-'+hash.toString(16),kind:'AI Practice',title:'AI 精準重練',prompt:l.retry_task,answer:l.success_check,reason:l.diagnosis}}

function mergeReviewNotes(state,review,{skill='AI',requestId=null,retryNoteId=null,now=Date.now()}={}){
 const source=state&&Array.isArray(state.notes)&&Array.isArray(state.attempts)?state:{notes:[],attempts:[],shadow:{}};const result={...source,notes:source.notes.map(n=>({...n})),attempts:[...source.attempts]};
 const add=n=>{if(!result.notes.some(x=>x.id===n.id))result.notes.push({...n,due:now,stage:0,misses:0,checks:[],source:skill})};
 if(review.lesson)add(lessonNote(review.lesson));
 for(const v of review.vocabulary||[]){if(!v.word||result.notes.some(n=>n.kind==='Vocabulary'&&normal(n.title)===normal(v.word)))continue;add({id:'ai-word-'+encodeURIComponent(normal(v.word)),kind:'Vocabulary',title:v.word,prompt:v.collocation,answer:v.meaning,reason:v.example+'（本次 AI 建議複習）'})}
 for(const p of review.priorities||[])add({id:'ai-task-'+normal(p.area)+'-'+normal(p.issue),kind:'AI Practice',title:p.area,prompt:p.issue,answer:p.practice,reason:review.lesson?.success_check||''});
 if(retryNoteId&&review.retry&&requestId){const n=result.notes.find(x=>x.id===retryNoteId);if(n&&!(n.retryRequests||[]).includes(requestId)){Object.assign(n,schedule(n,review.retry.passed,now));n.lastFeedback=review.retry.feedback;n.lastEvidence=review.retry.evidence;n.retryRequests=[...(n.retryRequests||[]),requestId].slice(-30)}}
 return result;
}

const api={normal,grade,schedule,analyse,wav,audit,lessonNote,mergeReviewNotes};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LTUPractice=api;
})(typeof window!=='undefined'?window:globalThis);
