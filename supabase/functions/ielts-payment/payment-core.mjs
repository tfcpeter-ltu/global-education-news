import {serverConfig} from './config.mjs';
import {validConfig,buildCheckout,verifyNotification,FEATURES,featureAllowed} from './newebpay.mjs';
const ORIGINS=new Set(['https://globalednews.com','https://www.globalednews.com']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENDPOINT='https://amaslsruxvgwpruykhmp.supabase.co/functions/v1/ielts-payment';
async function readRaw(req,max){if(Number(req.headers.get('content-length')||0)>max)throw Error('too_long');let size=0,text='';const reader=req.body?.getReader(),d=new TextDecoder();if(reader){while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>max){await reader.cancel();throw Error('too_long')}text+=d.decode(x.value,{stream:true})}text+=d.decode()}return text}
export function createPaymentHandler({env,configProvider,fetcher=fetch,now=()=>Date.now()}){return async req=>{
const url=new URL(req.url),action=url.searchParams.get('action')||'status',origin=req.headers.get('origin');
const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
if(ORIGINS.has(origin))headers['Access-Control-Allow-Origin']=origin;
const reply=(code,data)=>new Response(JSON.stringify(data),{status:code,headers});
// ReturnURL only returns the browser; it can never grant membership.
if(action==='return'&&['GET','POST'].includes(req.method))return new Response(null,{status:303,headers:{Location:'https://globalednews.com/ielts-ai-test/checkout.html?returned=1','Cache-Control':'no-store'}});
if(action!=='notify'&&origin&&!ORIGINS.has(origin))return reply(403,{error:'origin_denied'});
if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
const s=serverConfig(env);if(!s.url||!s.admin||!s.publicKey)return reply(503,{error:'setup_required'});
const rpc=async(name,body)=>{const r=await fetcher(s.url+'/rest/v1/rpc/'+name,{method:'POST',headers:s.headers,body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('storage_unavailable');return r.json()};
try{
if(action==='status'&&req.method==='GET'){const c=await configProvider();return reply(200,{configured:validConfig(c),checkout_enabled:validConfig(c)&&c.checkoutEnabled===true,environment:'production',merchant_id:'MS3851175934',merchant_name:'LTU 網路書局'})}
if(action==='notify'&&req.method==='POST'){
 const c=await configProvider();if(!validConfig(c))return reply(503,{error:'setup_required'});
 let receipt;try{const raw=await readRaw(req,65000);const pairs=new URLSearchParams(raw);if(['MerchantID','TradeInfo','TradeSha','Version'].some(k=>pairs.getAll(k).length!==1))throw Error();receipt=verifyNotification(Object.fromEntries(pairs),c)}catch{return reply(400,{error:'invalid_notification'})}
 const applied=await rpc('ielts_apply_payment',{p_merchant_id:receipt.merchantId,p_order_no:receipt.orderNo,p_amount:receipt.amount,p_status:receipt.status,p_trade_no:receipt.tradeNo,p_notice_hash:receipt.noticeHash});
 if(!applied.ok)return reply(409,{error:applied.error||'payment_conflict'});
 return reply(200,{received:true,duplicate:applied.duplicate===true});
}
if(!['access','order','checkout','admin'].includes(action))return reply(404,{error:'not_found'});
if((action==='checkout'&&req.method!=='POST')||(action!=='checkout'&&req.method!=='GET'))return reply(405,{error:'method_not_allowed'});
const auth=req.headers.get('authorization')||'';if(!/^Bearer \S+$/.test(auth))return reply(401,{error:'sign_in_required'});
const u=await fetcher(s.url+'/auth/v1/user',{headers:{apikey:s.publicKey,Authorization:auth},signal:AbortSignal.timeout(10000)});if(!u.ok)return reply(401,{error:'sign_in_required'});const user=await u.json();if(!UUID.test(user.id||'')||user.is_anonymous||!user.email_confirmed_at)return reply(403,{error:'verified_account_required'});
if(action==='admin'){const overview=await rpc('ielts_admin_overview',{p_user_id:user.id});return overview.authorized?reply(200,overview):reply(403,{error:'admin_required'})}
if(action==='access'){const access=await rpc('ielts_current_membership',{p_user_id:user.id});return reply(200,{access,features:Object.fromEntries(Object.keys(FEATURES).map(k=>[k,featureAllowed(access,k,now())]))})}
if(action==='order'){const id=url.searchParams.get('id');if(!UUID.test(id||''))return reply(400,{error:'invalid_order'});const r=await fetcher(s.url+'/rest/v1/ielts_payment_orders?select=id,plan_months,amount_twd,duration_days,status,paid_at,created_at&id=eq.'+id+'&user_id=eq.'+user.id,{headers:s.headers,signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();const rows=await r.json();return rows.length?reply(200,{order:rows[0]}):reply(404,{error:'order_not_found'})}
const c=await configProvider();if(!validConfig(c))return reply(503,{error:'setup_required'});if(c.checkoutEnabled!==true)return reply(503,{error:'checkout_closed'});
let body;try{body=JSON.parse(await readRaw(req,4096))}catch{return reply(400,{error:'invalid_input'})}if(!body||!UUID.test(body.request_id||'')||![1,2,3].includes(body.plan_months))return reply(400,{error:'invalid_input'});
const order=await rpc('ielts_create_payment_order',{p_user_id:user.id,p_request_id:body.request_id,p_plan_months:body.plan_months,p_merchant_id:c.merchantId});if(order.error)return reply(order.error==='order_limit'?429:409,{error:order.error});
try{const checkout=buildCheckout(order,c,ENDPOINT,user.email,now());return reply(200,{order_id:order.id,checkout})}catch{return reply(409,{error:'order_not_payable'})}
}catch{return reply(503,{error:'service_unavailable'})}
}}
