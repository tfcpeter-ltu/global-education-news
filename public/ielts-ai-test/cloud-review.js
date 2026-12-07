(function(){
  'use strict';
  window.LTUMountCloudReview=function(mount,options={}){
  const en=location.pathname.startsWith('/en/'),t=(zh,english)=>en?english:zh;
  const BASE='https://amaslsruxvgwpruykhmp.supabase.co',PUBLIC='sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV';
  const ENDPOINT=BASE+'/functions/v1/ielts-ai-review',SESSION='studyNavigatorMemberSession';
  if(!mount)return;
  const inline=options.inline===true,requests=new Map();
  mount.setAttribute('translate','no');
  let session=null,user=null,enabled=false,busy=false;
  try{session=JSON.parse(localStorage.getItem(SESSION)||'null')}catch{}
  const element=(tag,text,parent=mount)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(parent)parent.append(e);return e};
  const button=(text,action,parent)=>{const b=element('button',text,parent);b.type='button';b.addEventListener('click',action);return b};
  const saveSession=s=>{session=s;try{s?localStorage.setItem(SESSION,JSON.stringify(s)):localStorage.removeItem(SESSION)}catch{}};
  const message=code=>({
    invalid_audio:t('請選取口說工作區下載的 WAV 錄音。','Select a WAV downloaded from the speaking workspace.'),
    audio_duration:t('請使用 10–180 秒的錄音。','Use a 10–180-second recording.'),
    audio_too_quiet:t('錄音太輕或多數靜音，請靠近麥克風重錄。','The recording is too quiet. Move closer and record again.'),
    transcription_failed:t('錄音轉寫未完成，沒有自動重送。','Transcription failed; no automatic retry was made.'),
    speech_not_clear:t('錄音辨識內容不足，請檢查音量並重錄。','Insufficient speech was recognised. Check the recording volume.'),
    writing_model_incomplete:t('AI 範例未達此題型完整篇幅，已攔截；沒有自動重送。請先使用寫作工作台的完整教學範例。','The AI sample did not meet the required length and was rejected. No automatic retry was made. Use the full teaching example in the writing workspace.'),
    invalid_ai_response:t('AI 回覆未通過完整性檢查，沒有當成完整教學，也不會自動重送。','The AI response did not pass completeness checks and will not be retried automatically.'),
    setup_required:t('雲端 AI 尚在啟用設定中；下方本機複習可照常使用。','Cloud AI is awaiting activation. Local review below remains available.'),
    free_period_ended:t('本期免費 AI 額度使用期間已結束，不會自動轉為付費。','This free AI trial period has ended. It will not switch to paid usage.'),
    daily_limit_reached:t('今天已達 30 次 AI 嘗試上限，請明天再使用。','You have reached the limit of 30 AI attempts today. Please return tomorrow.'),
    trial_limit_reached:t('本期免費 AI 試用名額已用完，不會自動加購。','The free trial allowance has been used. No credits will be purchased automatically.'),
    provider_limit:t('目前 API 額度或流量已達上限，已停止呼叫。','The API quota or rate limit has been reached. Requests have stopped.'),
    verified_account_required:t('請先完成會員 Email 驗證。','Please verify your account email first.'),
    sign_in_required:t('請先登入學生會員。','Please sign in to your student account.'),
    processing:t('這次複習仍在處理，請稍後查看最近紀錄。','This review is still processing. Check your recent reviews shortly.'),
    invalid_input:t('請輸入 30 至 8,000 字元的複習內容。','Enter between 30 and 8,000 characters of practice material.'),
    storage_unavailable:t('雲端儲存暫時無法使用，尚未呼叫 AI。','Cloud storage is unavailable. AI has not been called.'),
  }[code]||t('服務暫時無法完成，請稍後再試；不會自動重複呼叫。','The request could not be completed. Try again later; no automatic AI retries are made.'));
  async function request(path,options={},retry=true){
    const headers={apikey:PUBLIC,'Content-Type':'application/json',...options.headers};if(session?.access_token)headers.Authorization='Bearer '+session.access_token;
    let r=await fetch(BASE+path,{...options,headers,signal:AbortSignal.timeout(options.method==='POST'&&path.includes('/functions/')?130000:12000)});
    if((r.status===401||(path==='/auth/v1/user'&&r.status===403))&&retry&&session?.refresh_token){
      const refresh=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token}),signal:AbortSignal.timeout(12000)});
      if(refresh.ok){saveSession(await refresh.json());return request(path,options,false)}saveSession(null);
    }
    let data;try{data=await r.json()}catch{data={}}if(!r.ok)throw Object.assign(new Error(message((r.status===401||(path==='/auth/v1/user'&&r.status===403))?'sign_in_required':data.error)),{code:data.error,status:r.status});return data;
  }
  element('p',inline?'WRITING COACH · CLOUD AI':'PERSONAL REVIEW · CLOUD AI').className='eyebrow';
  element('h2',inline?t('這篇作文，直接在這裡分析。','Analyse this essay right here.'):t('把今天的練習，變成下次的進步。','Turn today’s practice into your next step.'));
  element('p',inline?t('AI 會分析上方文章的差距，保留你的核心想法示範同題寫法，逐段拆解，再給你重寫任務。這是教學建議，不是官方 Band 評分。','AI analyses your essay, models the same question using your core ideas, explains each paragraph and gives a rewrite task. This is teaching guidance, not an official Band score.'):t('AI 依你提供的弱點或英文練習，整理複習重點、實用單字與 1／3／7 天練習。這是學習建議，不是官方 Band 評分。','AI turns your practice or self-reported weak points into priorities, useful vocabulary and a 1/3/7-day plan. This is study guidance, not an official Band score.'));
  const status=element('p',t('正在確認雲端 AI 狀態…','Checking cloud AI availability…'));status.setAttribute('role','status');
  element('p',t('免費 Beta：每位會員每天最多 30 次嘗試，至 2026/12/30 20:45（台灣時間）或本期名額用完即停止；不會自動扣款。','Free beta: up to 30 attempts per member per day, ending 30 Dec 2026 at 20:45 Taiwan time or when the trial allowance runs out. No automatic charges.')).className='muted';
  const account=element('div',null);account.className='cloud-account';
  const who=element('p','',account);
  const login=element('form',null,account);login.className='cloud-login';
  const emailLabel=element('label',t('會員 Email','Account email'),login);const email=element('input',null,emailLabel);email.type='email';email.autocomplete='username';email.required=true;
  const passwordLabel=element('label',t('密碼','Password'),login);const password=element('input',null,passwordLabel);password.type='password';password.autocomplete='current-password';password.required=true;
  const loginButton=element('button',t('登入學生會員','Sign in'),login);loginButton.type='submit';
  const memberLink=element('a',t('建立／管理免費學生帳號','Create or manage your free student account'),login);memberLink.href=(en?'/en':'')+'/study-abroad/member.html';
  const logout=button(t('登出','Sign out'),async()=>{try{await request('/auth/v1/logout',{method:'POST'})}catch{}saveSession(null);user=null;historyList.replaceChildren();historyTitle.hidden=true;result.replaceChildren();input.value='';consent.checked=false;audioFile.value='';audioConsent.checked=false;try{sessionStorage.removeItem('ltuIELTSRetryNote')}catch{}setAccount();},account);
  const form=element('form',null);form.className='cloud-material';
  const topicLabel=element('label',t('這次練習主題','Practice topic'),form),topic=element('select',null,topicLabel);
  for(const[id,zh,english]of [['education','教育與學習','Education'],['environment','環境與永續','Environment'],['technology','科技與社會','Technology'],['health','健康與生活','Health'],['work','工作與職涯','Work'],['cities','城市與交通','Cities']]){const o=element('option',t(zh,english),topic);o.value=id}
  const inputLabel=element('label',t('你的英文練習或想加強的弱點','Your practice text or areas to improve'),form),input=element('textarea',null,inputLabel);input.rows=7;input.maxLength=8000;input.minLength=30;input.required=true;
  input.placeholder=t('可貼上一段英文作文，或具體描述常犯的錯誤。','Paste an English practice passage or describe recurring difficulties.');
  const modeLabel=element('label',t('AI 教學方式','Coaching mode'),form),mode=element('select',null,modeLabel);
  for(const[id,zh,english]of [['review','弱點與單字複習','Weakness and vocabulary review'],['reading','閱讀診斷與解題方法','Reading diagnosis and strategy'],['writing','寫作改進、同題示範與逐段拆解','Writing feedback, model and paragraph breakdown'],['speaking','口說內容、成熟示範與重練','Speaking content, model and retry'],['retry','錯題新作答校核','Check a new retry answer']]){const o=element('option',t(zh,english),mode);o.value=id}
  const audioLabel=element('label',t('選取實際錄音 WAV（口說模式，10–180 秒，可留空做文字分析）','Actual WAV recording (speaking mode, 10–180 seconds; optional for text coaching)'),form),audioFile=element('input',null,audioLabel);audioFile.type='file';audioFile.accept='.wav,audio/wav';
  const audioConsentLabel=element('label',null,form),audioConsent=element('input',null,audioConsentLabel);audioConsent.type='checkbox';element('span',t('我同意將此錄音傳送至 OpenAI 轉寫與分析；雲端只保存逐字稿與分析，不保存原始錄音。','I consent to sending this recording to OpenAI for transcription and coaching. Only the transcript and analysis are saved to my account, not the original audio.'),audioConsentLabel);
  const audioHelp=element('p',t('先在口說工作區錄音並下載 WAV，再選取檔案。錄音與文字共用每天 30 次上限；失敗不會自動重送。','Record and download a WAV in the speaking workspace, then select it here. Audio and text share the 30-attempt daily limit. Failed requests are never retried automatically.'),form);
  const taskLabel=element('label',t('寫作題型（寫作模式使用）','Writing task type (writing mode only)'),form),taskType=element('select',null,taskLabel);for(const[id,title]of [['task2','Task 2 · Essay'],['academic_task1','Academic Task 1 · Data'],['general_task1','General Training Task 1 · Letter']]){const o=element('option',title,taskType);o.value=id}
  if(!inline)try{const draft=JSON.parse(sessionStorage.getItem('ltuIELTSCoachDraft')||'null');if(draft&&['reading','writing','speaking','retry'].includes(draft.mode)&&typeof draft.text==='string'){input.value=draft.text.slice(0,8000);mode.value=draft.mode;if(['task2','academic_task1','general_task1'].includes(draft.task_type))taskType.value=draft.task_type;sessionStorage.removeItem('ltuIELTSCoachDraft')}}catch{}
  if(!inline)button(t('帶入目前填寫的弱點','Use the weak points entered below'),()=>{const s=document.getElementById('manual-weakness')?.value||'';if(s.trim())input.value=s.slice(0,8000);else status.textContent=t('請先填寫下方弱點，或直接貼上英文練習。','Enter weak points below, or paste practice text here.');},form);
  const consentLabel=element('label',null,form);consentLabel.className='cloud-consent';const consent=element('input',null,consentLabel);consent.type='checkbox';consent.required=true;
  element('span',inline?t('我同意將上方題目與作文傳送至 OpenAI 進行寫作分析，並將結果存入我的會員帳號。請勿輸入個人聯絡資料。','I consent to sending the question and essay above to OpenAI for writing analysis and saving the result to my account. Do not include personal contact information.'):t('我同意將上方內容傳送至 OpenAI 產生複習，並將結果存入我的會員帳號。請勿輸入姓名、電話等個資。','I agree to send this material to OpenAI for review and save the result to my account. Do not include names, phone numbers or other personal details.'),consentLabel);
  const generate=element('button',inline?t('分析上方這篇作文','Analyse the essay above'):t('產生我的 AI 複習','Create my AI review'),form);generate.type='submit';generate.className='primary';
  function syncDraft(){if(!inline)return;const draft=options.getDraft();input.value=draft.text;mode.value='writing';taskType.value=draft.task_type||'task2';if(draft.topic)topic.value=draft.topic;}
  if(inline){for(const field of [inputLabel,modeLabel,taskLabel,audioLabel,audioConsentLabel,audioHelp])field.hidden=true;input.disabled=true;input.required=false;audioFile.disabled=true;syncDraft();element('p',t('直接使用上方目前的題目與文章；登入並勾選傳送同意後，才會呼叫 AI。結果在本頁下方顯示。','Uses the current question and essay above. Sign in and consent before analysing; results stay on this page.'),form);}
  const result=element('div',null);result.className='cloud-result';result.setAttribute('aria-live','polite');result.setAttribute('tabindex','-1');
  const historyTitle=element('h3',t('最近的雲端複習','Recent cloud reviews')),historyList=element('div',null);historyTitle.hidden=true;historyList.className='cloud-history';
  const refreshHistory=button(t('重新載入雲端紀錄','Refresh cloud history'),()=>loadHistory().catch(()=>status.textContent=message('storage_unavailable')),mount);
  function setAccount(){mount.setAttribute('aria-busy',String(busy));options.onBusyChange?.(busy);who.textContent=user?t('已登入：','Signed in: ')+user.email:t('使用與留學導航相同的免費學生會員帳號。','Use the same free student account as the study-abroad portal.');login.hidden=!!user;logout.hidden=!user;logout.disabled=busy;generate.disabled=!user||!enabled||busy;refreshHistory.hidden=!user;refreshHistory.disabled=busy;}
  function showReview(review,saved=true,snapshot=null){
    result.replaceChildren();element('h3',inline?t('這篇作文的 AI 分析結果','AI analysis of this essay'):t('你的個人複習重點','Your personal review'),result);if(inline&&snapshot){const source=element('details',null,result);element('summary',t('查看這次送出的題目與文章','View the submitted question and essay'),source);element('p',snapshot,source);}element('p',review.summary,result);
    if(review.audio){element('h3',t('由這份錄音辨識的實際內容','Recognised from this recording'),result);element('p',review.audio.transcript,result);element('p',review.audio.duration+' seconds · '+review.audio.words+' words · '+review.audio.words_per_minute+' recognised words/minute',result);element('p',t('語速含靜音，辨識可能有誤；不能據此判定發音分數或官方 Band。','Rate includes silence and recognition may contain errors. These measurements are not a pronunciation or official Band score.'),result);}
    if(review.retry){const r=review.retry;element('h3',r.passed?t('新作答符合這次目標','New answer meets this target'):t('仍有缺口，再練一小步','A gap remains; practise the next small step'),result);for(const k of ['feedback','evidence','next_task'])element('p',r[k],result);}
    const sections=[['priorities',t('先練這幾件事','Start here'),x=>[x.area,x.issue,x.practice]],['vocabulary',t('這次值得記住的單字','Words worth remembering'),x=>[x.word,x.meaning,x.collocation,x.example]],['schedule',t('1／3／7 天複習安排','Your 1/3/7-day plan'),x=>['Day '+x.day,x.focus,x.practice]]];
    if(review.lesson){const l=review.lesson;element('h3',t('你的差距與下一步','Your gaps and next steps'),result);element('p',l.diagnosis,result);element('h3',t('同題教學示範（非官方評分）','Same-question teaching model (not officially scored)'),result);const m=element('p',l.model_answer,result);m.style.whiteSpace='pre-wrap';for(const b of l.breakdown||[]){const a=element('article',null,result);element('h4',b.part,a);element('p',b.purpose,a);element('p',b.comparison,a)}element('h3',t('現在重寫／重說一次','Now rewrite or say it again'),result);element('p',l.retry_task,result);element('p',l.success_check,result);}
    const addNotes=button(t('把單字與改進任務加入重練筆記','Add vocabulary and improvement tasks to retry notebook'),()=>{try{let s=JSON.parse(localStorage.getItem('ltuIELTSLearningV1')||'null');if(!s||!Array.isArray(s.notes)||!Array.isArray(s.attempts))s={notes:[],attempts:[],shadow:{}};const add=(id,kind,title,prompt,answer,reason)=>{if(!s.notes.some(n=>n.id===id))s.notes.push({id,kind,title,prompt,answer,reason,due:Date.now(),stage:0,misses:1})};if(review.lesson){const n=window.LTUPractice.lessonNote(review.lesson);add(n.id,n.kind,n.title,n.prompt,n.answer,n.reason)}for(const v of review.vocabulary||[])add('ai-word-'+v.word,'Vocabulary',v.word,v.collocation,v.meaning,v.example);for(const p of review.priorities||[])add('ai-task-'+p.area+'-'+p.issue,'AI Practice',p.area,p.issue,p.practice,review.lesson?.success_check||'');localStorage.setItem('ltuIELTSLearningV1',JSON.stringify(s));window.dispatchEvent?.(new Event('ltu-ielts-notes-changed'));addNotes.textContent=t('單字與改進任務已自動加入重練筆記','Added. Open the learning centre to retry.');addNotes.disabled=true}catch{status.textContent=t('本機筆記儲存失敗，請先複製保存。','Local save failed. Please copy the result.')}},result);
    addNotes.click();
    const learn=element('a',t('開啟筆記與重練 ↗','Open notebook and retry ↗'),result);learn.href='learning.html#notebook';
    for(const[key,title,lines]of sections){element('h3',title,result);for(const row of review[key]||[]){const article=element('article',null,result);lines(row).forEach((line,i)=>element(i===0?'h4':'p',line,article));}}
    element('p',saved?t('結果已保存到你的帳號，可在其他裝置登入查看。','Saved to your account. Sign in on another device to read it.'):t('結果已產生，但雲端保存未成功；請先複製保存。','Your review was generated, but saving failed. Copy it before leaving.'),result).className='muted';
  }
  async function loadHistory(){
    if(!user)return;const owner=user.id;const rows=await request('/rest/v1/ielts_ai_reviews?select=request_id,created_at,result&state=eq.completed&order=created_at.desc&limit=5');if(user?.id!==owner)return;historyList.replaceChildren();historyTitle.hidden=!rows.length;
    for(const row of rows){const entry=element('div',null,historyList);button(new Date(row.created_at).toLocaleString(en?'en-GB':'zh-TW',{timeZone:'Asia/Taipei'}),()=>showReview(row.result),entry);button(t('刪除這筆複習','Delete this review'),async()=>{try{await request('/rest/v1/ielts_ai_reviews?request_id=eq.'+row.request_id,{method:'DELETE'});result.replaceChildren();await loadHistory()}catch{status.textContent=message('storage_unavailable')}},entry);}
  }
  login.addEventListener('submit',async event=>{event.preventDefault();loginButton.disabled=true;try{const r=await fetch(BASE+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({email:email.value.trim(),password:password.value}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();saveSession(await r.json());user=await request('/auth/v1/user');status.textContent=t('登入成功，可以產生與查看個人複習。','Signed in. You can create and view personal reviews.');await loadHistory()}catch{status.textContent=t('登入未成功，請確認帳號、密碼及 Email 驗證狀態。','Sign-in failed. Check your account, password and email verification.')}finally{password.value='';loginButton.disabled=false;setAccount()}});
  async function submit(event){
    event.preventDefault();if(busy)return;syncDraft();if(!user){status.textContent=message('sign_in_required');return}if(!enabled)return;if(!consent.checked){status.textContent=t('請先勾選內容傳送同意，再開始分析。','Please consent before starting the analysis.');consent.focus();return}if(input.value.trim().length<30||input.value.length>8000){status.textContent=message('invalid_input');return}
    const file=audioFile.files?.[0];if(file&&(mode.value!=='speaking'||!audioConsent.checked)){status.textContent=t('請選口說模式，並勾選錄音傳送同意。','Select speaking mode and consent to sending the recording.');return}if(file&&file.size>5760044){status.textContent=t('錄音超過 3 分鐘或不是工作區輸出的 WAV。','The recording exceeds 3 minutes or is not a workspace WAV.');return}
    busy=true;setAccount();const owner=user.id;let requestKey;status.textContent=inline?t('正在分析這篇作文，請留在本頁；完成後會在下方顯示結果。','Analysing this essay. Stay on this page; your result will appear below.'):t('正在處理你的實際練習，請稍候…','Processing your actual practice…');
    try{const verified=await request('/auth/v1/user');if(verified.id!==owner)throw Object.assign(new Error(message('sign_in_required')),{status:401});let audio;if(file){const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));audio=btoa(binary)}
      requestKey=inline?JSON.stringify([owner,input.value.trim(),taskType.value,topic.value]):null;if(requestKey&&!requests.has(requestKey))requests.set(requestKey,crypto.randomUUID());const body={request_id:requestKey?requests.get(requestKey):crypto.randomUUID(),text:input.value.trim(),topic:topic.value,language:en?'en':'zh',...(mode.value!=='review'?{mode:mode.value,...(mode.value==='writing'?{task_type:taskType.value}:{})}:{}),...(audio?{audio,consent_audio:true}:{})};
      const data=await request('/functions/v1/ielts-ai-review'+(audio?'?input=audio':''),{method:'POST',body:JSON.stringify(body)},false);let current;try{current=JSON.parse(localStorage.getItem(SESSION)||'null')}catch{}if(current?.user?.id&&current.user.id!==owner)throw Object.assign(new Error(message('sign_in_required')),{status:401});showReview(data.review,data.saved!==false,inline?body.text:null);if(inline){result.scrollIntoView({behavior:'smooth',block:'start'});result.focus({preventScroll:true});}
      if(mode.value==='retry'&&data.review.retry){try{const id=sessionStorage.getItem('ltuIELTSRetryNote'),state=JSON.parse(localStorage.getItem('ltuIELTSLearningV1')||'null'),note=state?.notes?.find(n=>n.id===id);if(note){const r=data.review.retry,now=Date.now();Object.assign(note,window.LTUPractice.schedule(note,r.passed,now));note.lastFeedback=r.feedback;note.lastEvidence=r.evidence;localStorage.setItem('ltuIELTSLearningV1',JSON.stringify(state))}sessionStorage.removeItem('ltuIELTSRetryNote')}catch{}}
      audioFile.value='';audioConsent.checked=false;status.textContent=data.cached?t('已顯示同一篇文章的既有分析，沒有再呼叫 AI。','Showing the existing analysis without another AI call.'):t('分析完成；結果已顯示在下方。','Analysis complete; your result is shown below.');try{await loadHistory()}catch{status.textContent=t('分析已完成並顯示；雲端紀錄列表暫時無法更新。','Analysis is displayed; the history list could not be refreshed.');}
    }catch(e){if(requestKey&&e.code&&e.code!=='processing')requests.delete(requestKey);if(e.status===401){user=null}status.textContent=(e.code||e.status)?e.message:inline?t('連線尚未確認結果，文章已保留，沒有自動重送。稍後再按分析，會先以同一編號確認這篇文章的結果。','The connection did not confirm a result. Your essay is preserved and no automatic retry was made. Try again to check this essay using the same request ID.'):(e.message||message('service_unavailable'))}finally{busy=false;setAccount()}
  }
  form.addEventListener('submit',submit);
  setAccount();
  const ready=(async()=>{try{const r=await fetch(ENDPOINT,{signal:AbortSignal.timeout(12000)});const state=await r.json();enabled=r.ok&&state.enabled;status.textContent=enabled?t('免費雲端 AI 複習已開放。','Free cloud AI review is available.'):message(state.reason)}catch{status.textContent=message('service_unavailable')}try{if(session){user=await request('/auth/v1/user');await loadHistory()}}catch{user=null}setAccount()})();
  return {open:async()=>{mount.hidden=false;mount.scrollIntoView({behavior:'smooth',block:'start'});await ready;if(user&&enabled&&consent.checked&&!busy)return submit({preventDefault(){}});status.textContent=!user?t('請在這裡登入；上方文章已保留，不用重新貼上。','Sign in here; your essay above is preserved.'):enabled?t('已讀取上方文章。勾選傳送同意，再按「分析上方這篇作文」。','Your essay is ready. Consent and select Analyse the essay above.'):status.textContent;},reset:()=>{result.replaceChildren();syncDraft();status.textContent=t('題目已切換；下次分析會使用上方目前的文章。','Question changed; the next analysis uses the current essay.');}};
  };
  const mount=document.getElementById('cloud-review');if(mount)window.LTUMountCloudReview(mount);
})();
