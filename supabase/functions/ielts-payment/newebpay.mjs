import {Buffer} from 'node:buffer';
import {createHash,createCipheriv,createDecipheriv,timingSafeEqual} from 'node:crypto';
export const GATEWAY='https://core.newebpay.com/MPG/mpg_gateway';
export const VERSION='2.3';
export const CATALOG='20261207-v1';
export const PLANS=Object.freeze({1:{months:1,price:3500,days:30},2:{months:2,price:6000,days:60},3:{months:3,price:8000,days:90}});
export function validConfig(c){return c?.mode==='production'&&c.merchantId==='MS3851175934'&&typeof c.hashKey==='string'&&typeof c.hashIv==='string'&&Buffer.byteLength(c.hashKey)===32&&Buffer.byteLength(c.hashIv)===16;}
export const digest=s=>createHash('sha256').update(s).digest('hex').toUpperCase();
export const sign=(info,c)=>digest('HashKey='+c.hashKey+'&'+info+'&HashIV='+c.hashIv);
export function encrypt(data,c){if(!validConfig(c))throw Error('production_config_required');const cipher=createCipheriv('aes-256-cbc',Buffer.from(c.hashKey),Buffer.from(c.hashIv));return Buffer.concat([cipher.update(data,'utf8'),cipher.final()]).toString('hex');}
export function buildCheckout(order,c,callbackBase,email,now=Date.now()){
 if(!validConfig(c)||order.environment!=='production'||order.merchant_id!==c.merchantId||order.catalog_version!==CATALOG||order.currency!=='TWD'||order.status!=='pending'||Date.parse(order.expires_at)<=now)throw Error('order_not_payable');
 const p=PLANS[order.plan_months];if(!p||order.amount_twd!==p.price||order.duration_days!==p.days)throw Error('price_mismatch');
 const base=new URL(callbackBase);if(base.protocol!=='https:'||base.hostname!=='amaslsruxvgwpruykhmp.supabase.co')throw Error('invalid_callback');
 const params={MerchantID:c.merchantId,RespondType:'JSON',TimeStamp:String(Math.floor(now/1000)),Version:VERSION,MerchantOrderNo:order.merchant_order_no,Amt:String(p.price),ItemDesc:`LTU IELTS AI Learning ${p.months}M`,NotifyURL:callbackBase+'?action=notify',ReturnURL:callbackBase+'?action=return',ClientBackURL:'https://globalednews.com/ielts-ai-test/checkout.html?returned=1',...(email&&email.length<=50?{Email:email}:{}),EmailModify:'1',CREDIT:'1',P3D:'1',APPLEPAY:'0',ANDROIDPAY:'0',SAMSUNGPAY:'0',InstFlag:'0',CreditRed:'0',UNIONPAY:'0',CREDITAE:'0',WEBATM:'0',VACC:'0',CVS:'0',BARCODE:'0',CVSCOM:'0',ESUNWALLET:'0',TAIWANPAY:'0',LINEPAY:'0',EZPAY:'0',EZPWECHAT:'0',EZPALIPAY:'0',BITOPRO:'0',AFTEE:'0',OPPAY:'0'};
 const info=encrypt(new URLSearchParams(params).toString(),c);
 return {environment:'production',gateway:GATEWAY,fields:{MerchantID:c.merchantId,TradeInfo:info,TradeSha:sign(info,c),Version:VERSION,EncryptType:'0'}};
}
export function verifyNotification(fields,c){
 if(!validConfig(c)||fields.MerchantID!==c.merchantId||fields.Version!==VERSION||(fields.EncryptType!==undefined&&String(fields.EncryptType)!=='0')||!/^[a-f0-9]{32,50000}$/i.test(fields.TradeInfo||'')||fields.TradeInfo.length%32!==0||!/^[a-f0-9]{64}$/i.test(fields.TradeSha||''))throw Error('invalid_notification');
 const a=Buffer.from(sign(fields.TradeInfo,c),'hex'),b=Buffer.from(fields.TradeSha,'hex');if(a.length!==b.length||!timingSafeEqual(a,b))throw Error('invalid_signature');
 const decipher=createDecipheriv('aes-256-cbc',Buffer.from(c.hashKey),Buffer.from(c.hashIv));const text=Buffer.concat([decipher.update(Buffer.from(fields.TradeInfo,'hex')),decipher.final()]).toString('utf8');
 let outer;try{outer=JSON.parse(text)}catch{outer=Object.fromEntries(new URLSearchParams(text))}
 let r=outer.Result??outer.result??outer;if(typeof r==='string'){try{r=JSON.parse(r)}catch{r=Object.fromEntries(new URLSearchParams(r))}}
 const status=String(outer.Status??outer.status??r.Status??'').toUpperCase(),merchant=r.MerchantID??outer.MerchantID,amount=String(r.Amt??'');
 if(merchant!==c.merchantId||!status||!/^[1-9][0-9]*$/.test(amount)||!Number.isSafeInteger(Number(amount))||!/^[A-Za-z0-9_]{1,30}$/.test(r.MerchantOrderNo||''))throw Error('invalid_receipt');
 if(status==='SUCCESS'&&(!/^[A-Za-z0-9_]{1,64}$/.test(r.TradeNo||'')||r.PaymentType!=='CREDIT'))throw Error('invalid_receipt');
 return {merchantId:merchant,orderNo:r.MerchantOrderNo,amount:Number(amount),status,tradeNo:r.TradeNo||null,noticeHash:digest(fields.TradeInfo+'|'+fields.TradeSha)};
}
export const FEATURES=Object.freeze({reading_training:1,writing_coach:1,listening_shadowing:1,speaking_practice:1,study_plan:1,personal_review:2,topic_vocabulary:2,spaced_review:2,topic_radar:3,revision_plan:3,summary_export:3,long_review:3});
export function featureAllowed(access,name,now=Date.now()){return !!access?.active&&access.environment==='production'&&access.starts_at&&Date.parse(access.starts_at)<=now&&Date.parse(access.ends_at)>now&&Number(access.plan_months)>=FEATURES[name];}
