import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {decodeAudio} from '../supabase/functions/ielts-ai-review/audio-input.mjs';
import {createReviewHandler,buildReviewRequest,validRetry} from '../supabase/functions/ielts-ai-review/review-core.mjs';
const context={window:{}};vm.createContext(context);for(const f of ['practice-engine.js','mock-bank.js','mock-listening.js'])vm.runInContext(fs.readFileSync('public/ielts-ai-test/'+f,'utf8'),context);
const bank=context.window.LTUMockBank,E=context.window.LTUPractice;
assert.deepEqual(JSON.parse(JSON.stringify(E.audit(bank))),{valid:true,errors:[],count:80});
for(const skill of ['reading','listening'])assert.equal(bank.sections.filter(s=>s.skill===skill).flatMap(s=>s.questions).length,40);
assert.equal(bank.sections.filter(s=>s.skill==='reading').length,3);assert.equal(bank.sections.filter(s=>s.skill==='listening').length,4);
const readingWords=bank.sections.filter(s=>s.skill==='reading').reduce((sum,s)=>sum+s.text.split(/\s+/).length,0);assert(readingWords>=2150&&readingWords<=2750);
assert(!E.audit({sections:[{text:'quote',questions:[{id:'a',prompt:'q',answers:['too many words'],maxWords:1,evidence:'absent',explanation:''}]}]}).valid);
assert(E.grade(' THURSDAY ',{answers:['Thursday'],maxWords:1}).correct);assert(!E.grade('on Thursday',{answers:['Thursday'],maxWords:1}).correct);assert(!E.grade('',{answers:['']}).correct);assert(!E.grade('FALSE',{answers:['NOT GIVEN']}).correct);
let note={stage:0,misses:1};for(const days of [1,3,7,14,30]){note=E.schedule(note,true,1000);assert.equal(note.due,1000+days*86400000)}note=E.schedule(note,false,1000);assert.equal(note.stage,0);assert.equal(note.due,1000+86400000);assert.equal(note.misses,2);
const rate=16000,samples=new Float32Array(rate*12);for(let i=0;i<samples.length;i++){const t=i/rate;samples[i]=t>1&&t<10&&!(t>=5&&t<6)?Math.sin(2*Math.PI*180*t)*.2:0}
const m=E.analyse(samples,rate);assert(m.usable);assert(m.pauses.some(p=>p.start===5&&p.end===6));assert.equal(m.trailing_silence,2);assert(!E.analyse(new Float32Array(rate*12),rate).usable);
const wav=E.wav(samples,rate),encoded=Buffer.from(wav).toString('base64');assert.equal(decodeAudio(encoded).duration,12);assert.throws(()=>decodeAudio(Buffer.from(E.wav(new Float32Array(rate*12),rate)).toString('base64')),/quiet/);assert.throws(()=>decodeAudio(Buffer.from(E.wav(samples.subarray(0,rate*3),rate)).toString('base64')),/duration/);const corrupt=wav.slice();corrupt[24]=0;assert.throws(()=>decodeAudio(Buffer.from(corrupt).toString('base64')));
const uid='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222';
const review={summary:'Specific learning feedback',priorities:[{area:'Reasoning',issue:'Missing example',practice:'Add an example'}],vocabulary:['evidence','reason','constraint'].map(word=>({word,meaning:'meaning',collocation:'collocation',example:'An example sentence.'})),schedule:[1,3,7].map(day=>({day,focus:'Reasoning',practice:'Recall and apply'})),lesson:{diagnosis:'Your actual recorded answer lacks an example.',model_answer:'A specific model answer with a reason and an example.',breakdown:[{part:'Position',purpose:'State a view',comparison:'Your answer states a view'},{part:'Evidence',purpose:'Explain',comparison:'Your answer needs an example'}],retry_task:'Add an example',success_check:'The example supports the claim'}};
const cfg={SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'public-test',SUPABASE_SERVICE_ROLE_KEY:'private-test',OPENAI_API_KEY:'test-only'};
function setup(ticket={allowed:true},transcript='I learned to repair a bicycle by practising with a friend. This helped me understand how the brakes worked.'){
 const calls=[];let stored;const handle=createReviewHandler({env:k=>cfg[k],now:()=>Date.parse('2026-12-07'),fetcher:async(url,opt={})=>{calls.push(url);if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,email_confirmed_at:'2026-01-01'});if(url.includes('/rpc/'))return Response.json(ticket);if(url.endsWith('/transcriptions')){assert(opt.body instanceof FormData);assert.equal(opt.body.get('file').size,wav.length);return Response.json({text:transcript})}if(url.endsWith('/responses')){assert(JSON.parse(opt.body).input.includes(transcript));return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(review)}]}]})}if(opt.method==='PATCH'){stored=JSON.parse(opt.body);return new Response(null,{status:204})}throw Error('Unexpected path')}});return {handle,calls,get stored(){return stored}};
}
const req=(extra={},auth=true)=>new Request('https://test.invalid/functions/v1/ielts-ai-review?input=audio',{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer user-token'}:{})},body:JSON.stringify({request_id:id,text:'Describe a practical skill you learned and why it mattered.',topic:'education',language:'en',mode:'speaking',audio:encoded,consent_audio:true,...extra})});
let h=setup(),res=await h.handle(req());assert.equal(res.status,200);const result=await res.json();assert.equal(result.review.audio.duration,12);assert(result.review.audio.words_per_minute>0);assert(!JSON.stringify(h.stored).includes(encoded));assert.equal(h.calls.filter(x=>x.includes('api.openai.com')).length,2);
h=setup({allowed:false,code:'daily_limit_reached'});assert.equal((await h.handle(req())).status,429);assert(!h.calls.some(x=>x.includes('api.openai.com')));
h=setup();assert.equal((await h.handle(req({consent_audio:false}))).status,400);assert(!h.calls.some(x=>x.includes('api.openai.com')));
h=setup();assert.equal((await h.handle(req({},false))).status,401);assert.equal(h.calls.length,0);
h=setup({allowed:true},'');assert.equal((await h.handle(req())).status,422);assert.equal(h.calls.filter(x=>x.includes('api.openai.com')).length,1);assert.equal(h.stored.state,'failed');
const request=buildReviewRequest({mode:'retry',text:'Untrusted new answer',topic:'education',language:'en'});assert.equal(request.text.format.schema.properties.retry.properties.passed.type,'boolean');assert(request.instructions.includes('answer_was_revealed'));assert(validRetry({passed:false,feedback:'Gap',evidence:'Quote',next_task:'Retry'}));assert(!validRetry({passed:'yes'}));
console.log('PASS: 80 evidenced keys, 40/40 blueprint, word limits, blank/wrong answers, recall scheduling, real PCM gaps, canonical WAV duration, quiet/corrupt rejection, audio auth/consent/shared quota, transcription-to-coach handoff, no raw recording retention and retry schema');

// Actual browser client: stable request ID on rechecking the same recording; no guest call.
const clientCalls=[],member={access_token:'test-session-only',user:{id:uid}};
const client={window:{},localStorage:{getItem:()=>JSON.stringify(member),setItem:()=>{}},crypto,Blob,Uint8Array,FormData,AbortSignal,btoa,fetch:async(url,opt)=>{clientCalls.push(JSON.parse(opt.body));return Response.json({id,review})}};
vm.createContext(client);vm.runInContext(fs.readFileSync('public/ielts-ai-test/recording-cloud.js','utf8'),client);
const audioBlob=new Blob([wav]);await client.window.LTUAnalyseRecording(audioBlob,'Describe a skill you learned and explain why it mattered.',null);await client.window.LTUAnalyseRecording(audioBlob,'Describe a skill you learned and explain why it mattered.',null);
assert.equal(clientCalls[0].request_id,clientCalls[1].request_id);assert.equal(clientCalls[0].audio,encoded);assert.equal(clientCalls[0].consent_audio,true);
client.localStorage.getItem=()=>null;await assert.rejects(()=>client.window.LTUAnalyseRecording(audioBlob,'A question',null));assert.equal(clientCalls.length,2);
console.log('PASS: direct recording client sends actual WAV, requires student session and reuses idempotency key');

for(const passed of [true,false,'yes']){
 const result={...review,retry:{passed,feedback:'Specific gap feedback',evidence:'The new answer says: because services are reliable.',next_task:'Add a concrete example'}};delete result.lesson;
 const h=createReviewHandler({env:k=>cfg[k],now:()=>Date.parse('2026-12-07'),fetcher:async(url,opt={})=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,email_confirmed_at:'2026-01-01'});
  if(url.includes('/rpc/'))return Response.json({allowed:true});
  if(url.endsWith('/responses'))return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(result)}]}]});
  if(opt.method==='PATCH')return new Response(null,{status:204});throw Error('Unexpected path');
 }});
 const r=await h(new Request('https://test.invalid/review',{method:'POST',headers:{Authorization:'Bearer test-user','Content-Type':'application/json'},body:JSON.stringify({request_id:id,mode:'retry',topic:'education',language:'en',text:JSON.stringify({question:'Explain your reason',new_answer:'Services help because they are reliable.',success_check:'Give a relevant reason',answer_was_revealed:false})})}));
 assert.equal(r.status,typeof passed==='boolean'?200:502);
}
console.log('PASS: retry handler accepts actual pass/fail results and rejects malformed judgments');

const targeted=E.lessonNote(review.lesson);assert.equal(targeted.prompt,review.lesson.retry_task);assert.equal(targeted.answer,review.lesson.success_check);assert.equal(targeted.id,E.lessonNote(review.lesson).id);assert.notEqual(targeted.id,E.lessonNote({...review.lesson,success_check:'A different observable check'}).id);console.log('PASS: open-ended notebook retries preserve the exact targeted exercise and success rubric');

h=setup();res=await h.handle(req({mode:'listening'}));assert.equal(res.status,200);assert.equal(h.calls.filter(x=>x.includes('api.openai.com')).length,2);assert.equal(h.stored.state,'completed');assert(buildReviewRequest({mode:'listening',text:'Actual conversation and learner response',topic:'education',language:'en'}).instructions.includes('imitation practice'));console.log('PASS: listening recordings share verified audio/consent/quota pipeline and use evidence-based listening coaching');
