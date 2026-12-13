import { FREE_END } from './review-core.mjs';
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
function adminConfig(env){
  let key=env('SUPABASE_SERVICE_ROLE_KEY')||'';
  try{key=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default||key}catch{}
  const headers={apikey:key,'Content-Type':'application/json'};
  if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
  return {key,url:env('SUPABASE_URL'),headers};
}
export function createKeyProvider({env,fetcher=fetch,now=()=>Date.now()}){
  let cached=null,checkedAt=0;
  async function rpc(name,body={}){
    const c=adminConfig(env);if(!c.key||!c.url)throw Error('setup required');
    const r=await fetcher(c.url+'/rest/v1/rpc/'+name,{method:'POST',headers:c.headers,body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('setup required');return r.json();
  }
  async function load(){
    if(now()-checkedAt<(cached?3600000:5000))return cached;
    try{
      const context=await rpc('ielts_read_key_context');
      if(!context?.encrypted_api_key){checkedAt=now();return null}
      const privateKey=await crypto.subtle.importKey('jwk',JSON.parse(context.private_jwk),{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
      const bytes=await crypto.subtle.decrypt({name:'RSA-OAEP'},privateKey,decode(context.encrypted_api_key));
      const value=new TextDecoder().decode(bytes);
      if(!/^sk-[A-Za-z0-9_-]+$/.test(value))throw Error('invalid key');
      cached=value;checkedAt=now();return cached;
    }catch{checkedAt=now();return null}
  }
  async function receiver(req){
    const origin=req.headers.get('origin');
    const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
    if(origin&&!['https://globalednews.com','https://www.globalednews.com'].includes(origin))return new Response('{}',{status:403,headers});
    if(origin)headers['Access-Control-Allow-Origin']=origin;
    if(req.method!=='GET'||now()>=Date.parse(FREE_END))return new Response('{}',{status:403,headers});
    try{
      let ctx=await rpc('ielts_read_key_context');
      if(ctx?.encrypted_api_key)return new Response(JSON.stringify({configured:true}),{headers});
      if(!ctx){
        const pair=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:4096,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
        const privateJwk=await crypto.subtle.exportKey('jwk',pair.privateKey),pub=await crypto.subtle.exportKey('jwk',pair.publicKey);
        ctx=await rpc('ielts_init_key_exchange',{p_private_jwk:JSON.stringify(privateJwk),p_public_jwk:{kty:pub.kty,n:pub.n,e:pub.e}});
      }
      // Never return private_jwk, private_secret_id, decrypted credentials or ciphertext.
      const pub=ctx.public_jwk;
      return new Response(JSON.stringify({exchange_id:ctx.exchange_id,public_jwk:{kty:pub.kty,n:pub.n,e:pub.e}}),{headers});
    }catch{return new Response(JSON.stringify({error:'setup_required'}),{status:503,headers})}
  }
  return {load,receiver};
}
