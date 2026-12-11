/* eslint-disable @typescript-eslint/no-require-imports -- Explicit, isolated test-project API probe; no payment calls. */
const fs=require('node:fs'),{randomUUID}=require('node:crypto'),{sandboxConfig}=require('./sandbox-config.cjs');
(async()=>{
 const config=sandboxConfig(process.argv[2]??'.env.sandbox.local');
 if(!config.PAYMENTS_TEST_SUPABASE_ANON_KEY)throw Error();
 const request=(suffix,key,init={})=>fetch(config.PAYMENTS_TEST_SUPABASE_URL+'/rest/v1/'+suffix,{...init,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000)});
 const service=config.PAYMENTS_TEST_SUPABASE_SERVICE_ROLE_KEY;
 const checks={};
 for(const table of ['orders','payment_facts','paypal_webhook_events']){
  const response=await request(table+'?select=*&limit=0',service);checks[table+'_server_read']=response.status===200;
  const denied=await request(table+'?select=*&limit=0',config.PAYMENTS_TEST_SUPABASE_ANON_KEY);checks[table+'_anon_denied']=[401,403].includes(denied.status);
 }
 const claim=await request('rpc/payment_claim',service,{method:'POST',body:JSON.stringify({p_id:'SYNTHETIC-NONEXISTENT-'+randomUUID(),p_kind:'reconcile',p_token:randomUUID()})});
 checks.server_rpc=claim.status===200&&(await claim.text()).trim()==='null';
 const denied=await request('rpc/payment_claim',config.PAYMENTS_TEST_SUPABASE_ANON_KEY,{method:'POST',body:JSON.stringify({p_id:'SYNTHETIC-NONEXISTENT',p_kind:'reconcile',p_token:randomUUID()})});checks.anon_rpc_denied=[401,403,404].includes(denied.status);
 fs.writeFileSync('docs/reports/test-supabase-api.json',JSON.stringify({checks,syntheticOnly:true},null,2)+'\n');
 console.log(JSON.stringify(checks));if(Object.values(checks).some(v=>!v))process.exitCode=1;
})().catch(()=>{console.error('Test database verification did not complete. No credentials or response data logged.');process.exitCode=1;});
