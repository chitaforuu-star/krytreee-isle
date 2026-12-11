/* eslint-disable @typescript-eslint/no-require-imports -- Restricted Sandbox operational command. */
require('./register-ts.cjs');
const {paymentRuntime}=require('../src/lib/payment-runtime.ts');
(async()=>{
 const [file,kind,id]=process.argv.slice(2);
 if(!file||!id||!['event','order'].includes(kind))throw Error('Usage: npm run payments:recover -- <dedicated sandbox env file> <event|order> <id>');
 process.loadEnvFile(file);
 if(process.env.PAYMENT_MODE!=='sandbox')throw Error('This recovery command only permits a dedicated Sandbox environment.');
 const {engine,store}=paymentRuntime();
 let result;
 if(kind==='event')result=await engine.recoverEvent(id);
 else {const order=await store.get('internal_order_id',id);if(!order)throw Error('Order not found');result=await engine.recoverOrder(id,process.env.SITE_URL??'http://localhost:3001');}
 console.log(JSON.stringify({status:result.paymentStatus??'EVENT_HANDLED',reviewRequired:result.reviewRequired??false}));
})().catch(()=>{console.error('Recovery did not complete. No automatic new payment was started. Check the dedicated Sandbox configuration and persisted event/order state.');process.exitCode=1;});
