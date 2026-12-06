import fs from 'node:fs';
import {buildReviewRequest,validReview} from '../supabase/functions/ielts-ai-review/review-core.mjs';
const file=process.argv[2];if(!file)throw Error('Supply the approved local env-file path.');
const content=fs.readFileSync(file,'utf8');const value=content.match(/^OPENAI_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g,'');
if(!value)throw Error('No key found in the approved file.');
const payload=buildReviewRequest({language:'zh',topic:'education',text:'Self-reported weakness: I can state an opinion but struggle to give a concrete example in an IELTS essay about university education. I also repeat the words good and important too often.'});
try{
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+value,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});
 if(!r.ok){console.log(JSON.stringify({ok:false,status:r.status}));process.exitCode=1}
 else{const data=await r.json();const text=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');let result;try{result=JSON.parse(text)}catch{}const valid=data.status==='completed'&&validReview(result);console.log(JSON.stringify({ok:valid,model:data.model,status:data.status,input_tokens:data.usage?.input_tokens,output_tokens:data.usage?.output_tokens,priorities:result?.priorities?.length,vocabulary:result?.vocabulary?.length}));if(!valid)process.exitCode=1}
}catch{console.log(JSON.stringify({ok:false,error:'Live request could not complete; no retry made.'}));process.exitCode=1}
