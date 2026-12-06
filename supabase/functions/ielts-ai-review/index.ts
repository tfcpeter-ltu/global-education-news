import { createReviewHandler } from './review-core.mjs';
import { createKeyProvider } from './secure-key.mjs';
const env=(name:string)=>Deno.env.get(name);
const keys=createKeyProvider({env});
const review=createReviewHandler({env,keyProvider:keys.load});
Deno.serve(req=>new URL(req.url).searchParams.get('setup')==='receiver'?keys.receiver(req):review(req));
