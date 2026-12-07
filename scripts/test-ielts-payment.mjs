import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createDecipheriv} from 'node:crypto';
import {PLANS,buildCheckout,encrypt,sign,verifyNotification,featureAllowed,validConfig} from '../supabase/functions/ielts-payment/newebpay.mjs';
import {createPaymentHandler} from '../supabase/functions/ielts-payment/payment-core.mjs';
const NOW=Date.parse('2026-12-07T02:00:00Z'),uid='11111111-1111-4111-8111-111111111111',rid='22222222-2222-4222-8222-222222222222';
const config={mode:'production',merchantId:'MS3851175934',hashKey:'K'.repeat(32),hashIv:'I'.repeat(16),checkoutEnabled:true};
const order=m=>({id:rid,user_id:uid,merchant_id:config.merchantId,merchant_order_no:'LTUI0123456789012345678901',environment:'production',catalog_version:'20261207-v1',currency:'TWD',status:'pending',plan_months:m,amount_twd:PLANS[m].price,duration_days:PLANS[m].days,expires_at:new Date(NOW+600000).toISOString()});
for(const m of [1,2,3]){const x=buildCheckout(order(m),config,'https://amaslsruxvgwpruykhmp.supabase.co/functions/v1/ielts-payment','learner@example.com',NOW);assert.equal(x.gateway,'https://core.newebpay.com/MPG/mpg_gateway');assert.equal(x.fields.Version,'2.3');const d=createDecipheriv('aes-256-cbc',Buffer.from(config.hashKey),Buffer.from(config.hashIv));const plain=Buffer.concat([d.update(Buffer.from(x.fields.TradeInfo,'hex')),d.final()]).toString();const p=new URLSearchParams(plain);assert.equal(p.get('Amt'),String(PLANS[m].price));assert.equal(p.get('P3D'),'1');assert.equal(p.get('CREDIT'),'1');assert.equal(p.get('AFTEE'),'0');assert.notEqual(p.get('NotifyURL'),p.get('ReturnURL'));assert.equal(p.get('Email'),'learner@example.com');assert.equal(x.fields.TradeSha,sign(x.fields.TradeInfo,config))}
assert.throws(()=>buildCheckout({...order(1),amount_twd:1},config,'https://amaslsruxvgwpruykhmp.supabase.co/functions/v1/ielts-payment','x@y.com',NOW));assert.equal(validConfig({...config,merchantId:'MS3521383927'}),false);
function notice(patch={}){const info=encrypt(JSON.stringify({Status:'SUCCESS',Result:{MerchantID:config.merchantId,Amt:3500,TradeNo:'TR123456789',MerchantOrderNo:order(1).merchant_order_no,PaymentType:'CREDIT',...patch}}),config);return {MerchantID:config.merchantId,Version:'2.3',TradeInfo:info,TradeSha:sign(info,config)}}
assert.equal(verifyNotification(notice(),config).amount,3500);assert.throws(()=>verifyNotification({...notice(),TradeSha:'0'.repeat(64)},config));assert.throws(()=>verifyNotification(notice({MerchantID:'OTHER'}),config));assert.throws(()=>verifyNotification(notice({PaymentType:'VACC'}),config));
const access={active:true,environment:'production',plan_months:2,starts_at:new Date(NOW-1000).toISOString(),ends_at:new Date(NOW+1000).toISOString()};assert.equal(featureAllowed(access,'personal_review',NOW),true);assert.equal(featureAllowed(access,'topic_radar',NOW),false);assert.equal(featureAllowed({...access,ends_at:new Date(NOW).toISOString()},'personal_review',NOW),false);assert.equal(featureAllowed(access,'unknown',NOW),false);
const env=k=>({SUPABASE_URL:'https://project.test',SUPABASE_SERVICE_ROLE_KEY:'server-test-key',SUPABASE_ANON_KEY:'public-test-key'}[k]);let calls=[];
function handler({open=true,applied={ok:true},member=access,admin={authorized:false}}={}){calls=[];return createPaymentHandler({env,now:()=>NOW,configProvider:async()=>({...config,checkoutEnabled:open}),fetcher:async(url,o={})=>{calls.push({url,body:o.body});if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,email:'learner@example.com',email_confirmed_at:'2026-01-01',is_anonymous:false});if(url.endsWith('/ielts_create_payment_order')){const b=JSON.parse(o.body);assert.equal(b.p_user_id,uid);assert.equal(b.p_merchant_id,config.merchantId);return Response.json(order(b.p_plan_months))}if(url.endsWith('/ielts_apply_payment'))return Response.json(applied);if(url.endsWith('/ielts_admin_overview')){assert.equal(JSON.parse(o.body).p_user_id,uid);return Response.json(admin)}if(url.endsWith('/ielts_current_membership')){assert.equal(JSON.parse(o.body).p_user_id,uid);return Response.json(member)}throw Error('Unexpected request')}})}
const req=(action,{auth=false,body,origin='https://globalednews.com',method=body===undefined?'GET':'POST'}={})=>new Request('https://test/ielts-payment?action='+action,{method,headers:{Origin:origin,...(auth?{Authorization:'Bearer student-session'}:{}),'Content-Type':action==='notify'?'application/x-www-form-urlencoded':'application/json'},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
let h=handler({open:false}),r=await h(req('status'));assert.deepEqual((await r.json()).checkout_enabled,false);assert.equal(calls.length,0);
h=handler();r=await h(req('checkout',{body:{plan_months:1,request_id:rid}}));assert.equal(r.status,401);assert.equal(calls.length,0);
h=handler({open:false});r=await h(req('checkout',{auth:true,body:{plan_months:1,request_id:rid}}));assert.equal(r.status,503);assert.equal((await r.json()).error,'checkout_closed');assert(!calls.some(x=>x.url.includes('create_payment_order')));
h=handler();r=await h(req('checkout',{auth:true,body:{plan_months:2,request_id:rid,amount:1,user_id:'attacker'}}));assert.equal(r.status,200);assert.equal((await r.json()).checkout.fields.MerchantID,config.merchantId);
h=handler();r=await h(req('checkout',{auth:true,body:{plan_months:3,request_id:rid},origin:'https://attacker.example'}));assert.equal(r.status,403);assert.equal(calls.length,0);
h=handler();r=await h(req('return',{body:new URLSearchParams(notice()).toString(),origin:'https://core.newebpay.com'}));assert.equal(r.status,303);assert.equal(calls.length,0);
h=handler();r=await h(req('notify',{body:new URLSearchParams({...notice(),TradeSha:'0'.repeat(64)}).toString(),origin:'https://core.newebpay.com'}));assert.equal(r.status,400);assert.equal(calls.length,0);
h=handler({applied:{ok:false,error:'receipt_mismatch'}});r=await h(req('notify',{body:new URLSearchParams(notice({Amt:1})).toString(),origin:'https://core.newebpay.com'}));assert.equal(r.status,409);
h=handler({applied:{ok:true,duplicate:true}});r=await h(req('notify',{body:new URLSearchParams(notice()).toString(),origin:'https://core.newebpay.com'}));assert.deepEqual(await r.json(),{received:true,duplicate:true});assert.equal(calls.length,1);
h=handler();r=await h(req('access',{auth:true}));assert.equal((await r.json()).features.topic_radar,false);
const sql=fs.readFileSync('docs/ielts-payment-schema-20261207.sql','utf8');for(const s of ['for update','unique(merchant_id,provider_trade_no)','payment_order_id uuid not null unique','amount_twd<>p_amount','checkout_enabled boolean not null default false','revoke all on function public.ielts_create_payment_order','using((select auth.uid())=user_id)'])assert.ok(sql.includes(s));assert.ok(!sql.includes('insert into auth.users'));assert.ok(!sql.includes('expires_at<=now()'));
console.log('PASS: official 2.3 CBC/SHA format, approved server prices, fixed merchant, signature and receipt guards, return cannot grant membership, closed checkout, owner identity, tier expiry and SQL atomic/idempotent constraints; no external calls');

for(const months of [1,2,3]){
 const member={active:true,environment:'production',plan_months:months,starts_at:new Date(NOW-1000).toISOString(),ends_at:new Date(NOW+months*86400000*30).toISOString()};
 h=handler({member});const response=await h(req('access',{auth:true}));const result=await response.json();
 for(const key of ['reading_training','writing_coach','listening_shadowing','speaking_practice','study_plan'])assert.equal(result.features[key],true);
 for(const key of ['personal_review','topic_vocabulary','spaced_review'])assert.equal(result.features[key],months>=2);
 for(const key of ['topic_radar','revision_plan','summary_export','long_review'])assert.equal(result.features[key],months===3);
 h=handler({member:{...member,ends_at:new Date(NOW).toISOString()}});const expired=await (await h(req('access',{auth:true}))).json();assert(Object.values(expired.features).every(x=>x===false));
 h=handler({member:{...member,starts_at:new Date(NOW+1000).toISOString()}});const future=await (await h(req('access',{auth:true}))).json();assert(Object.values(future.features).every(x=>x===false));
 const signed=notice({Amt:PLANS[months].price});h=handler();assert.equal((await h(req('notify',{body:new URLSearchParams(signed).toString(),origin:'https://core.newebpay.com'}))).status,200);assert.equal(JSON.parse(calls[0].body).p_amount,PLANS[months].price);
}
console.log('PASS: all 12 feature flags for each paid tier, expired/future denial and correctly signed notifications for all three amounts');

// Exercise the actual checkout script without any network or gateway submission.
const {default:vm}=await import('node:vm');
for(const tier of [1,2,3]){
 const nodes=new Map(),storage=new Map([['studyNavigatorMemberSession',JSON.stringify({access_token:'fixture-only'})]]);
 function el(){return {value:'1',checked:false,disabled:false,textContent:'',children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]}}}
 const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,el());return nodes.get(id)},createElement:el,body:{append(){throw Error('unexpected gateway form')}}};
 const member={active:true,environment:'production',plan_months:tier,starts_at:new Date(NOW-1000).toISOString(),ends_at:new Date(NOW+86400000).toISOString()};
 const featureKeys={reading_training:1,writing_coach:1,listening_shadowing:1,speaking_practice:1,study_plan:1,personal_review:2,topic_vocabulary:2,spaced_review:2,topic_radar:3,revision_plan:3,summary_export:3,long_review:3};
 const context=vm.createContext({document:doc,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},URLSearchParams,AbortSignal,Date,crypto:{randomUUID:()=>rid},setTimeout(){throw Error('no pending order expected')},clearTimeout(){},location:{search:'?plan='+tier},fetch:async url=>{
 if(url.endsWith('/auth/v1/user'))return Response.json({id:uid,email:'fixture@example.com',email_confirmed_at:'2026-01-01'});
 if(url.endsWith('action=status'))return Response.json({configured:true,checkout_enabled:false});
 if(url.endsWith('action=access'))return Response.json({access:member,features:Object.fromEntries(Object.entries(featureKeys).map(([k,v])=>[k,tier>=v]))});
 throw Error('unexpected network route '+url);
 }});
 context.window=context;context.BandLabPlanCatalog={getPlan:m=>({price:PLANS[m].price,days:PLANS[m].days})};
 vm.runInContext(fs.readFileSync('public/ielts-ai-test/checkout.js','utf8'),context);
 for(let n=0;n<20;n++)await new Promise(resolve=>setImmediate(resolve));
 assert.equal(doc.getElementById('pay-button').disabled,true);
 assert.match(doc.getElementById('plan-total').textContent,new RegExp(PLANS[tier].price.toLocaleString('zh-TW')));
 assert.match(doc.getElementById('membership-info').textContent,new RegExp(tier+' 個月'));
 const entries=doc.getElementById('membership-features').children;
 assert.equal(entries.length,12);assert.equal(entries.filter(x=>x.textContent.startsWith('已開通')).length,[0,5,8,12][tier]);
}
console.log('PASS: real checkout UI loads all tier entitlements from server, correct totals and disabled production payment; zero external calls');

h=handler();assert.equal((await h(req('admin'))).status,401);h=handler();assert.equal((await h(req('admin',{auth:true}))).status,403);h=handler({admin:{authorized:true,scope:'ielts_only',orders:0}});r=await h(req('admin',{auth:true}));assert.equal(r.status,200);assert.equal((await r.json()).scope,'ielts_only');console.log('PASS: IELTS admin requires verified server identity and scoped database authorization; normal members denied');
