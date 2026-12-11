/* eslint-disable @typescript-eslint/no-require-imports -- Production audit: HEAD/GET only, never RPC or customer rows. */
const fs=require('node:fs'),{parseEnv}=require('node:util');
(async()=>{
 const config=parseEnv(fs.readFileSync('.env.local','utf8'));
 const origin=new URL(config.SUPABASE_URL);if(origin.protocol!=='https:'||!config.SUPABASE_SERVICE_ROLE_KEY)throw Error();
 const base=origin.origin+'/rest/v1/';
 const request=(suffix,method='HEAD',extra={})=>fetch(base+suffix,{method,headers:{apikey:config.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+config.SUPABASE_SERVICE_ROLE_KEY,Prefer:'count=exact',...extra},signal:AbortSignal.timeout(20000)});
 const result={scope:'Existing configured production Supabase; read-only REST metadata and HEAD counts only',connection:false,tables:{},statusCounts:{},catalogMetadataUnavailable:['constraints','indexes','RLS','triggers','RPC execution grants'],directSqlAccess:false};
 const metadata=await request('','GET',{Accept:'application/openapi+json'});
 result.metadataHttpStatus=metadata.status;result.connection=metadata.ok;
 if(metadata.ok){const data=await metadata.json();for(const table of ['orders','paypal_webhook_events','payment_facts']){const schema=data.definitions?.[table];result.tables[table]={exposedInOpenApi:!!schema,columns:schema?Object.entries(schema.properties??{}).map(([name,p])=>({name,type:p.type,format:p.format,required:(schema.required??[]).includes(name)})):[]};}}
 const count=async suffix=>{const r=await request(suffix);const m=r.headers.get('content-range')?.match(/\/(\d+)$/);return{httpStatus:r.status,count:r.ok&&m?Number(m[1]):null};};
 result.orderTotal=await count('orders?select=id');result.webhookTotal=await count('paypal_webhook_events?select=id');
 if(result.orderTotal.count!==null){for(const status of ['CREATED','CREATING','APPROVED','COMPLETED','CAPTURING','CREATE_UNKNOWN','CAPTURE_UNKNOWN','REVIEW_REQUIRED','FAILED','DENIED','CANCELLED','CANCELED','PENDING','REFUNDED','PARTIALLY_REFUNDED','VOIDED','SAVED','PAYER_ACTION_REQUIRED']){const r=await count('orders?select=id&payment_status=eq.'+status);if(r.count===null)throw Error();if(r.count)result.statusCounts[status]=r.count;}result.statusCountsNotCoveredByKnownLabels=result.orderTotal.count-Object.values(result.statusCounts).reduce((a,b)=>a+b,0);result.countsAreSeparateRequests=true;}
 if(result.orderTotal.count!==null){
  // Fetch only the non-personal status field; never IDs, amounts, addresses or raw payloads.
  const distribution={};let offset=0;
  while(offset<result.orderTotal.count){const r=await request('orders?select=payment_status&order=id.asc&offset='+offset+'&limit=1000','GET');if(!r.ok)throw Error();const rows=await r.json();if(!rows.length)break;for(const row of rows){const label=/^[A-Z_]{1,40}$/.test(row.payment_status)?row.payment_status:'OTHER_STATUS_REDACTED';distribution[label]=(distribution[label]??0)+1;}offset+=rows.length;}
  result.statusCounts=distribution;result.statusRowsCounted=offset;result.statusCountsNotCoveredByKnownLabels=0;
 }
 fs.writeFileSync('docs/reports/production-readonly-rest-audit.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
})().catch(()=>{console.error('Read-only REST audit incomplete. No credentials, server error bodies or customer records printed.');process.exitCode=1;});
