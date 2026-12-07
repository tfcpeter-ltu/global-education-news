import {createPaymentConfig} from './config.mjs';
import {createPaymentHandler} from './payment-core.mjs';
const env=(name:string)=>Deno.env.get(name);
const configProvider=createPaymentConfig({env});
Deno.serve(createPaymentHandler({env,configProvider}));
