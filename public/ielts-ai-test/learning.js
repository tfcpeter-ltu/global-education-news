(function(){
'use strict';
const D=window.LTULessons,root=document.getElementById('workspace'),notice=document.getElementById('notice');
const KEY='ltuIELTSLearningV1';let state;try{state=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}state=state&&Array.isArray(state.notes)&&Array.isArray(state.attempts)?state:{notes:[],attempts:[],shadow:{}};state.shadow||={};
let cleanup=()=>{},current='reading';
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{notice.textContent='此瀏覽器無法儲存，請匯出筆記後再離開。'}}
function el(tag,text,parent=root,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e}
function btn(text,fn,parent=root,secondary=false){const e=el('button',text,parent,secondary?'secondary':'');e.type='button';e.onclick=fn;return e}
function panel(title){const p=el('section',null,root,'panel');if(title)el('h2',title,p);return p}
function msg(text){notice.textContent=text}
function note(id,kind,title,prompt,answer,reason){let n=state.notes.find(n=>n.id===id);if(n){n.misses=(n.misses||1)+1;n.due=Date.now();n.stage=0}else state.notes.push({id,kind,title,prompt,answer,reason,due:Date.now(),stage:0,misses:1});save()}
function attempt(kind,correct,total,seconds){state.attempts.push({kind,correct,total,seconds,at:Date.now()});state.attempts=state.attempts.slice(-100);save()}
function choice(q,parent){const f=el('fieldset',null,parent);f.dataset.group='group'+Math.random().toString(36).slice(2);el('legend',q.q,f);q.options.forEach((text,i)=>{const l=el('label',null,f),r=el('input',null,l);r.type='radio';r.name=f.dataset.group;r.value=i;l.append(document.createTextNode(text))});return()=>{const v=f.querySelector('input:checked');return v?Number(v.value):null}}
function teach(parent,title,text){const p=el('div',null,parent,'feedback');el('strong',title,p);el('p',text,p)}
function sendAI(mode,material,task_type){if(material.length>8000){msg('內容超過 8,000 字元，請縮短後再送出；沒有截斷你的作答。');return}try{sessionStorage.setItem('ltuIELTSCoachDraft',JSON.stringify({mode,text:material,...(task_type?{task_type}:{})}));location.href='review.html#cloud-review'}catch{msg('無法開啟雲端草稿，請直接複製文字到雲端 AI。')}}
const tabs=[['reading','Reading 閱讀'],['writing','Writing 寫作'],['listening','Listening 跟讀'],['speaking','Speaking 口說'],['vocabulary','我的單字庫'],['notebook','筆記 / 重練'],['progress','進步紀錄']];
tabs.forEach(([id,title])=>{const b=btn(title,()=>show(id),document.getElementById('skills'));b.dataset.skill=id});
function show(id){cleanup();cleanup=()=>{};window.speechSynthesis?.cancel();current=id;root.replaceChildren();msg('');document.querySelectorAll('[data-skill]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.skill===id)));({reading,writing,listening,speaking,vocabulary,notebook,progress}[id]||reading)();history.replaceState(null,'','#'+id)}
function reading(){
const p=panel('先找出你閱讀卡在哪裡。');el('p','用一篇原創短文檢查定位、同義改寫、數字、推論與 NOT GIVEN。先看正確率與時間，再練方法；這 6 題不換算 Band。',p);
const start=btn('開始 6 題閱讀診斷',()=>{start.disabled=true;run.hidden=false;began=performance.now();},p);const run=el('div',null,p);run.hidden=true;let began=0;
el('h3',D.reading.title,run);D.reading.paragraphs.forEach((x,i)=>el('p',String.fromCharCode(65+i)+'. '+x,run,'reading'));
const getters=D.reading.questions.map(q=>choice(q,el('div',null,run,'question'))),out=el('div',null,run);
const submit=btn('交卷，找出我的弱點',()=>{const values=getters.map(f=>f());if(values.some(x=>x===null)){msg('請先回答全部 6 題。');return}submit.disabled=true;const seconds=Math.max(1,Math.round((performance.now()-began)/1000));let correct=0;out.replaceChildren();D.reading.questions.forEach((q,i)=>{const ok=values[i]===q.answer;if(ok)correct++;else note('read-'+i,'Reading',q.tag,q.q,q.options[q.answer],q.teach+' 原文：'+q.evidence);teach(out,(ok?'✓ ':'待加強 ')+(i+1)+'. '+q.tag,'答案：'+q.options[q.answer]+'。原文：'+q.evidence+'。'+q.teach)});attempt('Reading',correct,6,seconds);el('h3',`${correct} / 6 · ${seconds} 秒`,out);el('p',correct<5?'先把錯的題型練會，再追求速度。已將實際錯題放進你的重練清單。':'這次理解穩定。下一步用限時訓練檢查能否更快掌握主旨。',out);btn('把診斷交給雲端 AI 排練習',()=>sendAI('reading',JSON.stringify({passage:D.reading.paragraphs,questions:D.reading.questions.map((q,i)=>({question:q.q,student:q.options[values[i]],correct:q.options[q.answer],evidence:q.evidence})),seconds,correct,total:6})),out);},run);
const v=panel('遇到的單字，不要只看過就算了。');D.reading.vocab.forEach(([word,meaning,collocation,example])=>{const r=el('div',null,v,'notebook-row');el('strong',word+' · '+meaning,r);el('p',collocation+' — '+example,r);btn('加入我的單字本',()=>{note('vocab-'+word,'Vocabulary',word,collocation,meaning,example);msg('已加入單字本，現在就可以遮答案回想。')},r,true)});
const speed=panel('10 秒 → 20 秒 → 30 秒，練出段落骨架。');el('p','先抓「誰、做什麼、為什麼、轉折」。限時結束會遮住文章，再回答主旨。時間只是訓練目標，不是考試標準。',speed);D.speed.forEach((s,i)=>btn(`${i+1} 段 · ${(i+1)*10} 秒`,()=>speedDrill(i,speed),speed,true));const slot=el('div',null,speed);slot.id='speed-slot';
}
let speedTimer;
function speedDrill(i){clearInterval(speedTimer);const slot=document.getElementById('speed-slot');slot.replaceChildren();const s=D.speed[i];let remain=(i+1)*10,clock=el('p',remain+' 秒',slot,'timer'),text=el('p',s.p,slot,'reading');const answer=el('div',null,slot);answer.hidden=true;const get=choice({q:s.q,options:s.options},answer);btn('檢查理解',()=>{const v=get();if(v===null)return msg('請先選一個答案。');const correct=v===s.answer;teach(answer,correct?'抓到重點了':'先拆段落，再整合',s.teach);attempt('Speed '+(i+1),correct?1:0,1,(i+1)*10);if(!correct)note('speed-'+i,'Reading','段落整合',s.q,s.options[s.answer],s.teach)},answer);const timer=speedTimer=setInterval(()=>{clock.textContent=--remain+' 秒';if(remain<=0){clearInterval(timer);text.hidden=true;answer.hidden=false;clock.textContent='回想剛剛的段落骨架，再作答。'}},1000);const old=cleanup;cleanup=()=>{old();clearInterval(timer)};}
function writing(){const p=panel('同一題，不只改錯，還要看懂好文章怎麼想。');const select=el('select',null,p);D.writing.forEach((x,i)=>{const o=el('option',x.name,select);o.value=i});const prompt=el('h3','',p),guide=el('p','',p),label=el('label','你的文章',p),essay=el('textarea',null,label,'essay');essay.placeholder='Write your answer here…';const count=el('p','',p,'muted');let oldIndex=0;const load=()=>{const t=D.writing[Number(select.value)];prompt.textContent=t.prompt;guide.textContent=t.guide;essay.value=localStorage.getItem('ltuEssay'+select.value)||'';count.textContent=essay.value.trim().split(/\s+/).filter(Boolean).length+' words'};essay.oninput=()=>{try{localStorage.setItem('ltuEssay'+select.value,essay.value)}catch{}count.textContent=essay.value.trim().split(/\s+/).filter(Boolean).length+' words'};select.onchange=()=>{oldIndex=Number(select.value);load();model.replaceChildren();btn('看原創教學示範與段落拆解',showModel,model)};load();
btn('AI 分析：差距、同題示範、逐段拆解',()=>{if(essay.value.trim().length<80)return msg('請先寫至少 80 個字元，讓 AI 有實際內容可分析。');sendAI('writing','Question: '+D.writing[select.value].prompt+'\nStudent answer:\n'+essay.value,select.value==='1'?'academic_task1':'task2')},p);
el('p','雲端 AI 會依你的內容指出缺口、保留你的核心想法改寫示範、解釋各段目的並給重寫任務。需登入，與免費複習共用每天 30 次上限。',p,'muted');
const model=panel('先學會一個可重複使用的寫作方法。');const showModel=()=>{model.replaceChildren();const t=D.writing[select.value];el('h2','原創教學示範',model);el('p','此範例展示高分寫作的組織方法，未經官方評分；AI 個人化同題改寫需送出你的文章。',model,'muted');el('p',t.model,model,'reading');t.breakdown.forEach(x=>el('p',x,model));btn('記住這個架構',()=>{note('writing-'+select.value,'Writing','段落架構',t.prompt,t.breakdown.join('\n'),'重寫你的 overview／thesis，再用主張、原因、例子與意義發展主體段。');msg('寫作架構已加入重練清單。')},model,true)};btn('看原創教學示範與段落拆解',showModel,model);
}
function listening(){const p=panel('每天 10 組，從聽懂到跟得上。');el('p','每組依序：不看稿聽 → 說出重點 → 對照文字 → 分句跟讀 → 整段重錄。這批是原創會話與瀏覽器合成英語，不是官方音檔或「九分錄音」。',p);const today=new Date().toLocaleDateString('sv-SE'),done=state.shadow[today]||[];const dailyCount=el('p',`今日完成 ${done.length} / 10 組`,p,'metric');const choose=el('select',null,p);D.dialogues.forEach((x,i)=>{const o=el('option',(i+1)+'. '+x[0]+(done.includes(i)?' ✓':''),choose);o.value=i});const slot=el('div',null,p);let activeCleanup=()=>{};function render(){dailyCount.textContent=`今日完成 ${(state.shadow[today]||[]).length} / 10 組`;activeCleanup();window.speechSynthesis?.cancel();slot.replaceChildren();const i=Number(choose.value),d=D.dialogues[i];btn('① 不看稿，先聽一次',()=>speak(d[1].replace(/^[AB]: /gm,'')),slot);const response=el('label','② 你聽到的關鍵資訊（英文）',slot),input=el('textarea',null,response);input.rows=2;const detail=el('details',null,slot);el('summary','③ 對答案、看原文與聽力陷阱',detail);el('p',d[1],detail,'reading');el('p','重點：'+d[2]+'。'+d[3],detail);d[1].split('\n').forEach(line=>btn('跟讀：'+line,()=>speak(line.replace(/^[AB]: /,''),.82),detail,true));el('p','④ 每句聽完跟著說，再錄下整段，回放比較停頓和重音。',slot);activeCleanup=recorder(slot,'Shadow this conversation and retain its key information: '+d[1]);btn('這組還不熟，排進重練',()=>{note('shadow-'+i,'Listening',d[0],d[1],d[2],d[3]);msg('已記錄，回到筆記即可重聽、遮答案回想。')},slot,true);btn('完成一組，進下一組',()=>{if(input.value.trim().length<3)return msg('請先記下你聽懂的關鍵資訊，再標記完成。');const a=state.shadow[today]||[];if(!a.includes(i))a.push(i);state.shadow[today]=a;save();if(i<9){choose.value=i+1;render()}else show('listening')},slot)}choose.onchange=render;render();cleanup=()=>{activeCleanup();window.speechSynthesis?.cancel()};}
function speak(text,rate=1){if(!('speechSynthesis'in window))return msg('此瀏覽器沒有語音合成，請看文字跟讀。');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';u.rate=rate;speechSynthesis.speak(u)}
function recorder(parent,questionText){
 let stream=null,record=null,url=null,stopped=false,timer,blob=null,lastAnalysis=null,recordedQuestion=null;
 const status=el('p','錄音留在此頁；分析音量、停頓不使用 API。離開前可下載。',parent,'muted'),audio=el('audio',null,parent),report=el('div',null,parent);audio.controls=true;audio.hidden=true;
 const download=el('a','下載 WAV 錄音',parent);download.hidden=true;
 const cloud=el('a','帶這份錄音到雲端 AI 分析 →',parent);cloud.href='review.html#cloud-review';cloud.hidden=true;cloud.onclick=()=>{try{const question=parent.querySelector('h3')?.textContent||'Describe what you practised in this recording.';sessionStorage.setItem('ltuIELTSCoachDraft',JSON.stringify({mode:'speaking',text:'Please analyse my actual recording in response to this question: '+question}))}catch{}};
 const start=btn('開始錄音',async()=>{start.disabled=true;try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});if(stopped){stream.getTracks().forEach(t=>t.stop());return}
  const chunks=[];const select=parent.querySelector('select');if(select)select.disabled=true;record=new MediaRecorder(stream);record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  record.onstop=async()=>{const select=parent.querySelector('select');if(select)select.disabled=false;clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());if(stopped)return;start.disabled=true;stop.disabled=true;status.textContent='正在此裝置分析錄音…';
   let ctx;try{ctx=new AudioContext();const decoded=await ctx.decodeAudioData(await new Blob(chunks,{type:record.mimeType}).arrayBuffer());if(stopped)return;const mono=new Float32Array(Math.min(decoded.length,Math.floor(decoded.sampleRate*180)));for(let c=0;c<decoded.numberOfChannels;c++){const channel=decoded.getChannelData(c);for(let j=0;j<mono.length;j++)mono[j]+=channel[j]/decoded.numberOfChannels}
    const m=window.LTUPractice.analyse(mono,decoded.sampleRate),bytes=window.LTUPractice.wav(mono,decoded.sampleRate);blob=new Blob([bytes],{type:'audio/wav'});if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);audio.src=url;audio.hidden=false;download.href=url;download.download='ltu-ielts-practice.wav';download.hidden=false;report.replaceChildren();recordedQuestion=questionText||parent.querySelector('h3')?.textContent||'Describe a skill you learned and explain why it matters.';
    el('h3','這次錄音的實際證據',report);el('p','長度 '+m.duration+' 秒 · 有聲活動約 '+m.active_seconds+' 秒 · 段中低音量間隔 ≥0.7 秒：'+m.pauses.length+' 段',report);
    el('p','這是音量門檻估計，背景噪音與輕聲會影響結果；低音量不一定是猶豫，不換算發音或雅思分數。',report,'muted');
    m.pauses.slice(0,12).forEach(g=>btn(g.start+'–'+g.end+' 秒：回聽前後',()=>{audio.currentTime=Math.max(0,g.start-2);audio.play().catch(()=>msg('請按播放器播放。'))},report,true));
    const prior=state.attempts.filter(x=>x.kind==='Recording').at(-1);if(prior?.audio)el('p','上次 '+prior.audio.duration+' 秒／'+prior.audio.pauses+' 段低音量間隔 → 這次 '+m.duration+' 秒／'+m.pauses.length+' 段。不同題目長度不同，間隔少不代表程度必然提高。',report);
    state.attempts.push({kind:'Recording',correct:null,total:null,seconds:m.duration,at:Date.now(),audio:{duration:m.duration,pauses:m.pauses.length,active:m.active_seconds}});state.attempts=state.attempts.slice(-100);save();
    status.textContent=m.usable?'本機分析完成。下載 WAV，進雲端選取同一檔案；AI 會直接聽錄音轉寫，再分析內容。':'錄音太短、太輕或失真；請靠近麥克風，錄至少 10 秒、清楚說出 2–3 句再試。';cloud.hidden=!m.usable;
    if(m.usable){const consentLabel=el('label',null,report),consent=el('input',null,consentLabel);consent.type='checkbox';consentLabel.append(document.createTextNode('我同意把這份錄音送至 OpenAI 轉寫與教學分析；帳號保存逐字稿與分析，不保存原始錄音。共用每天 30 次免費上限。'));
     const comparison=lastAnalysis?.question===recordedQuestion?lastAnalysis.transcript:null;const aiStatus=el('p','',report),aiOut=el('div',null,report),analyse=btn('直接分析這份錄音',async()=>{if(!consent.checked){aiStatus.textContent='請先勾選錄音傳送同意。';return}analyse.disabled=true;start.disabled=true;aiStatus.textContent='正在轉寫實際錄音，再分析你的表達…';
      try{const data=await window.LTUAnalyseRecording(blob,recordedQuestion,comparison);if(stopped)return;aiOut.replaceChildren();const r=data.review;el('h3','這份錄音的逐字稿與改進方法',aiOut);el('p',r.audio.transcript,aiOut,'compare');el('p',r.audio.duration+' 秒 · '+r.audio.words_per_minute+' 辨識字／分鐘（含靜音，非發音分數）',aiOut);el('p',r.lesson.diagnosis,aiOut);el('h3','同題表達示範',aiOut);el('p',r.lesson.model_answer,aiOut,'reading');r.lesson.breakdown.forEach(x=>teach(aiOut,x.part,x.purpose+' '+x.comparison));el('h3','下一次，集中修這一點',aiOut);el('p',r.lesson.retry_task,aiOut);el('p',r.lesson.success_check,aiOut);lastAnalysis={question:recordedQuestion,transcript:r.audio.transcript};if(!state.notes.some(n=>n.id==='voice-'+data.id))note('voice-'+data.id,'Speaking','錄音後的針對重練',r.lesson.retry_task,r.lesson.success_check,r.lesson.diagnosis);aiStatus.textContent=data.saved===false?'分析完成，但雲端儲存未成功；先保留畫面與下載錄音。':'已完成並存入你的會員歷史；重新錄同題，可比較前後作答。';
      }catch(e){if(!stopped)aiStatus.textContent=e.message}finally{if(!stopped){analyse.disabled=false;start.disabled=false}}
     },report);
    }
   }catch{status.textContent='此瀏覽器無法解碼錄音，請改用 Chrome 或 Edge。'}finally{await ctx?.close();if(!stopped)start.disabled=false}
  };record.start();start.disabled=true;stop.disabled=false;status.textContent='錄音中，最多 3 分鐘。';timer=setTimeout(()=>{if(record?.state==='recording')record.stop()},180000)
 }catch{start.disabled=false;stream?.getTracks().forEach(t=>t.stop());msg('無法使用麥克風。請允許權限再試。')}},parent);
 const stop=btn('停止錄音',()=>{clearTimeout(timer);if(record?.state==='recording')record.stop()},parent,true);stop.disabled=true;
 return()=>{stopped=true;clearTimeout(timer);if(record?.state==='recording')record.stop();stream?.getTracks().forEach(t=>t.stop());if(url)URL.revokeObjectURL(url);blob=null};
}
function speaking(){const p=panel('有想法、有細節，說出自己的答案。');const select=el('select',null,p);D.speaking.forEach((x,i)=>{const o=el('option',x.part,select);o.value=i});const question=el('h3',D.speaking[0].prompt,p);el('p','Part 2：準備 1 分鐘，回答 1–2 分鐘。Part 3：先表達觀點，再解釋原因、舉例並補充限制。練習目標 7–8 分，不是保證分數。',p);cleanup=recorder(p);const label=el('label','你的英文逐字稿（可用瀏覽器辨識或自行輸入）',p),input=el('textarea',null,label);input.placeholder='Speak, transcribe, then improve…';const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition;let recognizing=false;if(Recognition){recognition=new Recognition();recognition.lang='en-GB';recognition.continuous=true;recognition.interimResults=false;recognition.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)input.value+=(input.value?' ':'')+e.results[i][0].transcript};recognition.onend=()=>{recognizing=false;recognize.textContent='用瀏覽器辨識逐字稿'};recognition.onerror=()=>msg('語音辨識未完成，可直接輸入逐字稿。');const recognize=btn('用瀏覽器辨識逐字稿',()=>{if(recognizing){recognition.stop();return}try{recognition.start();recognizing=true;recognize.textContent='停止辨識'}catch{msg('辨識忙碌，請稍後再試。')}},p,true);const old=cleanup;cleanup=()=>{recognition.stop();old()};el('p','瀏覽器語音辨識可能把語音傳給瀏覽器供應商；僅在你按下辨識時啟動。它不是發音評分。',p,'muted')}
btn('AI 比較我的答案與成熟表達',()=>{if(input.value.trim().length<40)return msg('請先錄音並輸入至少 40 個字元的英文逐字稿。');sendAI('speaking','Question: '+D.speaking[select.value].prompt+'\nStudent transcript:\n'+input.value)},p);el('p','雲端 AI 分析逐字稿的內容、邏輯、用字和句型；不從文字臆測發音、停頓或實際口語 Band。',p,'muted');const d=el('details',null,p);el('summary','聽一個成熟的回答，拆解表達',d);const model=el('p',D.speaking[0].model,d,'reading');btn('聽示範',()=>speak(D.speaking[select.value].model),d,true);el('p','觀點 → 原因 → 具體經驗／例子 → 反思或限制。先想內容，不是堆難字。',d);select.onchange=()=>{question.textContent=D.speaking[select.value].prompt;model.textContent=D.speaking[select.value].model;input.value=''};}

function vocabulary(){
 const p=panel('只練還不熟的字。');el('p','英文先遮住，看中文意思拼出單字。未到期先收起；連續答對三次可暫停日常清單，忘了再排回。這些是你在此裝置收集的字，不是填好的示範進度。',p);
 const words=state.notes.filter(n=>n.kind==='Vocabulary'),now=Date.now();
 const due=words.filter(n=>!n.vocabPaused&&(n.due||0)<=now),paused=words.filter(n=>n.vocabPaused);
 el('p','我的單字 '+words.length+' 個 · 今天到期 '+due.length+' 個 · 已熟暫收 '+paused.length+' 個',p,'vocab-stats');
 const controls=el('div',null,p,'vocab-controls'),slot=el('div',null,p);let view='due';
 function render(){slot.replaceChildren();const rows=view==='all'?words:view==='paused'?words.filter(n=>n.vocabPaused):words.filter(n=>!n.vocabPaused&&(n.due||0)<=Date.now());
 if(!rows.length)el('p',view==='due'?'今天沒有到期的字。到閱讀教室收集不熟的字，或查看全部單字。':'這個分類目前沒有單字。',slot);
 rows.forEach(n=>{const row=el('article',null,slot,'notebook-row vocab-quiz'),isDue=!n.vocabPaused&&(n.due||0)<=Date.now();
 el('p',n.vocabPaused?'已熟暫收，不佔今天清單':isDue?'今天複習':'下次 '+new Date(n.due).toLocaleDateString('zh-TW'),row,'badge');
 if(view==='paused'){el('h3',n.title,row);el('p',n.answer,row);btn('我又忘了，排回今天',()=>{n.vocabPaused=false;n.stage=0;n.due=Date.now();save();vocabulary()},row,true);return}
 el('p',n.answer,row,'compare');const label=el('label','從意思回想英文單字',row),input=el('input',null,label);input.type='text';input.autocomplete='off';input.spellcheck=false;const result=el('p','',row);const detail=el('details',null,row);el('summary','看英文、搭配詞與例句',detail);el('h3',n.title,detail);el('p',n.prompt,detail);el('p',n.reason,detail);let revealed=false,submitted=false;detail.ontoggle=()=>{if(detail.open)revealed=true};
 btn('校核單字',()=>{if(submitted)return;if(!input.value.trim())return msg('請先寫下英文單字。');const correct=window.LTUPractice.grade(input.value,{answers:[n.title]}).correct;
 if(revealed||!isDue){result.textContent=correct?'練習答對；已看答案或尚未到期，不累加掌握次數。':'再對照英文與例句。這次只算練習，不改到期進度。';detail.open=true;return}
 submitted=true;Object.assign(n,window.LTUPractice.schedule(n,correct));n.vocabPaused=correct&&n.stage>=3;save();result.textContent=correct?(n.vocabPaused?'連續三次到期校核正確，先從日常清單收起。':'正確！已安排下一次，今天不必重複刷同一個字。'):'這個字還不熟，已排到明天重練。';detail.open=true;input.disabled=true;
 },row);
 });}
 btn('今天到期',()=>{view='due';render()},controls,true);btn('全部單字',()=>{view='all';render()},controls,true);btn('已熟暫收',()=>{view='paused';render()},controls,true);
 const link=el('a','到閱讀教室收集單字 →',p);link.href='reading.html';render();
}

function notebook(){
 const p=panel('先作答、再校核，留下真正的重練證據。');el('p','客觀題由答案校核；開放題交給 AI 比較原錯誤、改善目標與新作答。自行回想不再計為已掌握。',p);
 btn('匯出我的筆記與進度',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='ltu-ielts-notebook.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)},p,true);
 if(!state.notes.length)el('p','先做閱讀診斷或模考，錯題會自動進入這裡。',p);
 state.notes.slice().sort((a,b)=>a.due-b.due).forEach(n=>{
 const row=el('article',null,p,'notebook-row');el('span',n.kind+' · '+(n.due<=Date.now()?'今天複習':new Date(n.due).toLocaleDateString())+' · 已校核 '+(n.checks||[]).length+' 次',row,'badge');el('h3',n.title,row);
 const idx=/^read-(\d+)$/.exec(n.id),q=idx?D.reading.questions[Number(idx[1])]:null;
 if(q)D.reading.paragraphs.forEach(x=>el('p',x,row,'reading'));
 if(n.context&&n.kind==='Reading')el('p',n.context,row,'reading');el('p',n.prompt,row,'compare');const response=el('textarea',null,row);response.placeholder='不要先看答案，寫下新的答案。';response.rows=2;
 const feedback=el('p','',row),detail=el('details',null,row);el('summary','完成作答後查看解說',detail);el('p',n.answer,detail,'compare');el('p',n.reason,detail);
 let exposed=false;detail.ontoggle=()=>{if(detail.open)exposed=true};
 if(q||n.answers||n.kind==='Vocabulary')btn('校核我的新答案',()=>{
  if(!response.value.trim())return msg('請先作答。');if(exposed){feedback.textContent='你已看過答案，這次只算練習。重新開啟筆記後遮答案再測。';return}
  const g=window.LTUPractice.grade(response.value,{answers:q?[q.options[q.answer],String(q.answer+1)]:n.answers||[n.answer],maxWords:n.maxWords||0});
  const updated=window.LTUPractice.schedule(n,g.correct);Object.assign(n,updated);save();detail.open=true;exposed=true;
  feedback.textContent=g.correct?'答案正確。已依實際校核安排下一次；仍需隔天遮答案再答。':'答案尚未符合。對照證據，明天重練；不是按「想起來」就算掌握。';
 },row);
 else btn('AI 校核這次重練',()=>{if(response.value.trim().length<20)return msg('請先寫至少 20 個字元的新答案。');try{sessionStorage.setItem('ltuIELTSRetryNote',n.id)}catch{}sendAI('retry',JSON.stringify({question:n.prompt,original_error:n.reason,success_check:n.answer,new_answer:response.value,answer_was_revealed:exposed}));},row);
 if(n.kind==='Listening')btn('重聽原段',()=>speak((n.context||n.prompt).replace(/^[A-Za-z]+: /gm,'')),row,true);
 });
}
function progress(){const p=panel('看得見的進步，來自實際練習。');el('p','只顯示你在此裝置完成的練習，不填入示範分數。不同比例、不同難度的短題不能換算雅思總分。',p);if(!state.attempts.length){el('p','還沒有紀錄。從一組閱讀診斷開始。',p);return}const kinds=[...new Set(state.attempts.map(x=>x.kind))];kinds.forEach(kind=>{const rows=state.attempts.filter(x=>x.kind===kind);if(kind==='Recording'){el('p','錄音 '+rows.length+' 次；每次的長度與低音量間隔會在錄音後比較，不顯示假分數。',p);return}const first=rows[0],last=rows.at(-1);teach(p,kind+' · '+rows.length+' 次',`第一次 ${first.correct}/${first.total}，${first.seconds} 秒 → 最近 ${last.correct}/${last.total}，${last.seconds} 秒。重做同題反映熟悉程度；請搭配新題確認遷移能力。`)});state.attempts.slice(-12).reverse().forEach(x=>el('p',new Date(x.at).toLocaleString()+' · '+x.kind+' · '+x.correct+'/'+x.total+' · '+x.seconds+' 秒',p));}
window.addEventListener?.('ltu-ielts-notes-changed',()=>{try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(saved?.notes)){state.notes=saved.notes;if(current==='vocabulary')vocabulary()}}catch{}});
show(tabs.some(x=>x[0]===location.hash.slice(1))?location.hash.slice(1):(document.body.dataset.entry||'reading'));
})();
