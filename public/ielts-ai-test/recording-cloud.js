(function(){'use strict';
const BASE='https://amaslsruxvgwpruykhmp.supabase.co',PUBLIC='sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV',KEY='studyNavigatorMemberSession',ids=new WeakMap();
const session=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const messages={sign_in_required:'請先從「雲端 AI / 登入」登入免費學生會員，再回來分析錄音。',daily_limit_reached:'今天已達 30 次 AI 嘗試上限，明天再練；沒有自動重送。',trial_limit_reached:'本期免費額度已用完，已停止，不會加購。',free_period_ended:'免費使用期間已結束，不會轉成付費。',audio_too_quiet:'錄音太輕或大多靜音，請靠近麥克風重新錄音。',audio_duration:'請錄製 10–180 秒。',invalid_audio:'錄音格式未通過檢查，請重新錄製。',speech_not_clear:'未辨識到足夠的英文，請先回聽並確認音量。',provider_limit:'API 額度或流量上限，已停止，不會加購。',processing:'這份錄音仍在處理，稍後再按會使用同一編號，不會自動重送。',failed:'這次分析未完成；沒有自動重試。請先回聽修正，再錄一份新作答。'};
window.LTUAnalyseRecording=async function(blob,question,previous){
 let s=session();const owner=s?.user?.id;if(!s?.access_token||!owner)throw Error(messages.sign_in_required);
 if(blob.size>5760044)throw Error(messages.audio_duration);
 let id=ids.get(blob);if(!id){id=crypto.randomUUID();ids.set(blob,id)}
 const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
 const text='Question: '+question+(previous?'\nEarlier attempt on the same question, for comparison only:\n'+previous.slice(0,3000)+'\nCompare the actual NEW recording against the earlier attempt with concrete quotations; do not assume it improved.':'');
 const body=JSON.stringify({request_id:id,mode:'speaking',topic:'education',language:'zh',text,audio:btoa(binary),consent_audio:true});
 const call=()=>fetch(BASE+'/functions/v1/ielts-ai-review?input=audio',{method:'POST',headers:{apikey:PUBLIC,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(140000)});
 let r;try{r=await call();if(r.status===401&&s.refresh_token){const refreshed=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token}),signal:AbortSignal.timeout(12000)});if(!refreshed.ok)throw Error(messages.sign_in_required);s=await refreshed.json();if(s.user?.id!==owner||session()?.user?.id!==owner)throw Error(messages.sign_in_required);localStorage.setItem(KEY,JSON.stringify(s));r=await call()}}catch(e){throw Error(e.message?.startsWith('請先')?e.message:'網路或服務未完成；不會自動重送。可稍後再按以同一編號確認結果。')}
 const data=await r.json();if(!r.ok)throw Error(messages[data.error]||'錄音分析未完成，沒有自動重送。');if(session()?.user?.id!==owner)throw Error('會員已切換，未顯示上一位會員的分析。');return data;
};
})();
