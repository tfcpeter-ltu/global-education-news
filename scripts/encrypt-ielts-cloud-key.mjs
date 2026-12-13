// Reads only the approved local key file. Emits an encrypted envelope, never plaintext.
import fs from 'node:fs';
const file=process.argv[2];if(!file)throw Error('Approved env-file path required');
const endpoint='https://amaslsruxvgwpruykhmp.supabase.co/functions/v1/ielts-ai-review?setup=receiver';
try{
 const response=await fetch(endpoint,{signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error();
 const receiver=await response.json();if(receiver.configured){console.log(JSON.stringify({configured:true}));process.exit(0)}
 if(!/^[0-9a-f-]{36}$/.test(receiver.exchange_id)||receiver.public_jwk?.kty!=='RSA'||receiver.public_jwk.n.length<680)throw Error();
 const raw=fs.readFileSync(file,'utf8');const value=raw.match(/^OPENAI_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g,'');
 if(!/^sk-[A-Za-z0-9_-]+$/.test(value||''))throw Error();
 const publicKey=await crypto.subtle.importKey('jwk',receiver.public_jwk,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 const bytes=await crypto.subtle.encrypt({name:'RSA-OAEP'},publicKey,new TextEncoder().encode(value));
 console.log(JSON.stringify({exchange_id:receiver.exchange_id,ciphertext:Buffer.from(bytes).toString('base64url')}));
}catch{console.log(JSON.stringify({error:'Secure credential envelope could not be prepared; no plaintext was emitted.'}));process.exitCode=1}
