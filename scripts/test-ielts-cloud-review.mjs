import assert from 'node:assert/strict';
import {createReviewHandler,validReview,buildReviewRequest,FREE_END} from '../supabase/functions/ielts-ai-review/review-core.mjs';
const uid='11111111-1111-4111-8111-111111111111',rid='22222222-2222-4222-8222-222222222222';
const review={summary:'Review your paragraph development.',priorities:[{area:'Examples',issue:'Self-reported lack of examples',practice:'Add one specific example.'}],vocabulary:['retain','curriculum','accessible'].map(word=>({word,meaning:'meaning',collocation:'useful collocation',example:'This is an original example.'})),schedule:[1,3,7].map(day=>({day,focus:'Examples',practice:'Write and review one paragraph.'}))};
const cfg={SUPABASE_URL:'https://test.supabase.co',SUPABASE_ANON_KEY:'public-test',SUPABASE_SERVICE_ROLE_KEY:'private-test',OPENAI_API_KEY:'test-only-key'};
const input={request_id:rid,topic:'education',language:'en',text:'I need to improve my paragraph examples and make my argument clearer.'};
const req=(body=input,auth=true,origin='https://globalednews.com')=>new Request('https://test/functions/v1/ielts-ai-review',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...(auth?{Authorization:'Bearer user-session'}:{})},body:JSON.stringify(body)});
let calls=[],finished=[];
function setup({now=Date.parse('2026-12-07T01:00:00Z'),key=true,verified=true,ticket={allowed:true},provider=review,providerStatus=200,save=true}={}){
 calls=[];finished=[];
 return createReviewHandler({now:()=>now,env:k=>(!key&&k==='OPENAI_API_KEY')?'':cfg[k],fetcher:async(url,options={})=>{
   calls.push({url,body:options.body,headers:options.headers});
   if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,is_anonymous:false,email_confirmed_at:verified?'2026-01-01':null});
   if(url.includes('/rpc/')){assert.equal(JSON.parse(options.body).p_user_id,uid);return Response.json(ticket)}
   if(url.startsWith('https://api.openai.com')){assert.equal(options.headers.Authorization,'Bearer test-only-key');return Response.json(providerStatus===200?{status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(provider)}]}]}:{error:{message:'never surface provider detail'}},{status:providerStatus})}
   if(options.method==='PATCH'){finished.push(JSON.parse(options.body));return new Response(null,{status:save?204:503})}
   throw Error('Unexpected request');
 }});
}
let h=setup(),r=await h(req({...input,user_id:'attacker-user'}));assert.equal(r.status,200);assert.equal((await r.json()).saved,true);assert.equal(finished[0].state,'completed');assert.equal(calls.filter(c=>c.url.includes('api.openai.com')).length,1);
h=setup();r=await h(req(input,false));assert.equal(r.status,401);assert.equal(calls.length,0);
h=setup();r=await h(req(input,true,'https://attacker.example'));assert.equal(r.status,403);assert.equal(calls.length,0);
h=setup({key:false});r=await h(req());assert.equal(r.status,503);assert.equal(calls.length,0);
h=setup({now:Date.parse(FREE_END)});r=await h(req());assert.equal(r.status,503);assert.equal(calls.length,0);
h=setup({verified:false});r=await h(req());assert.equal(r.status,403);assert.equal(calls.length,1);
h=setup();r=await h(req({...input,text:'x'.repeat(8001)}));assert.equal(r.status,400);assert(!calls.some(c=>c.url.includes('api.openai.com')));
h=setup({ticket:{allowed:false,code:'daily_limit_reached'}});r=await h(req());assert.equal(r.status,429);assert(!calls.some(c=>c.url.includes('api.openai.com')));
h=setup({ticket:{allowed:false,code:'cached',result:review}});r=await h(req());assert.equal((await r.json()).cached,true);assert(!calls.some(c=>c.url.includes('api.openai.com')));
h=setup({providerStatus:429});r=await h(req());assert.equal(r.status,429);assert.equal(calls.filter(c=>c.url.includes('api.openai.com')).length,1);assert.equal(finished[0].state,'failed');assert(!JSON.stringify(await r.json()).includes('never surface'));
h=setup({provider:{summary:'broken'}});r=await h(req());assert.equal(r.status,502);assert.equal(finished[0].state,'failed');
h=setup({save:false});r=await h(req());assert.equal((await r.json()).saved,false);
assert(validReview(review));assert(!validReview({...review,schedule:[review.schedule[0],review.schedule[0],review.schedule[0]]}));
const payload=buildReviewRequest(input);assert.equal(payload.store,false);assert.equal(payload.max_output_tokens,1800);assert(!payload.tools);assert.equal(payload.text.format.strict,true);
h=setup();r=await h(req({...input,mode:'invent-a-score'}));assert.equal(r.status,400);assert(!calls.some(c=>c.url.includes('api.openai.com')));
h=setup();r=await h(req({...input,mode:'writing'}));assert.equal(r.status,502);assert.equal(finished[0].state,'failed');
const lesson={diagnosis:'Your paragraph needs evidence.',model_answer:('An original same-question teaching response. ').repeat(55),breakdown:[{part:'Introduction',purpose:'State a position',comparison:'The student has no clear position'},{part:'Body',purpose:'Explain and illustrate',comparison:'The student supplies no example'}],retry_task:'Write a claim and a specific example.',success_check:'Both sentences answer the question.'};
h=setup({provider:{...review,lesson}});r=await h(req({...input,mode:'writing'}));assert.equal(r.status,200);assert.deepEqual((await r.json()).review.lesson,lesson);assert.equal(calls.filter(c=>c.url.includes('api.openai.com')).length,1);assert.equal(JSON.parse(calls.find(c=>c.url.includes('api.openai.com')).body).max_output_tokens,6000);
console.log('PASS: verified auth, ownership, origin, input limits, expiry, no-key stop, quota, zero-cost cached retry, one provider attempt, invalid output rejection and cloud-save warning');

const quotaStatus=await (await setup()(new Request('https://test/status'))).json();assert.equal(quotaStatus.daily_limit,30);assert.equal(quotaStatus.trial_limit,1000);assert.equal(quotaStatus.free_until,FREE_END);
console.log('PASS: public status declares the actual 30/day, 1000/trial limits and unchanged expiry');
