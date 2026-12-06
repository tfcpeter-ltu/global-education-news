import { createReviewHandler } from './review-core.mjs';
Deno.serve(createReviewHandler({env:(name:string)=>Deno.env.get(name)}));
