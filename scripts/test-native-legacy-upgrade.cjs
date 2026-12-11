/* eslint-disable @typescript-eslint/no-require-imports -- Separate synthetic pre-migration database on the local test cluster only. */
const fs=require('node:fs'),assert=require('node:assert/strict'),{Client}=require('pg'),{nativeConfig,profileName}=require('./native-test-config.cjs');
(async()=>{
 const c=nativeConfig(),database='krytreee_upgrade_'+Date.now();
 const admin=new Client({host:c.host,port:c.port,database:'postgres',user:'kry_bootstrap',password:c.adminPassword});await admin.connect();try{await admin.query('create database '+database+' owner kry_owner');}finally{await admin.end();}
 const owner=new Client({host:c.host,port:c.port,database,user:'kry_owner',password:c.ownerPassword});await owner.connect();try{
  await owner.query(fs.readFileSync('supabase/schema.sql','utf8'));
  await owner.query(fs.readFileSync('supabase/migrations/20260829_secure_payment_tables.sql','utf8'));
  await owner.query("insert into public.orders(internal_order_id,paypal_order_id,payment_status,product_name,quantity,item_subtotal,shipping_amount,total_amount,currency) values('SYNTHETIC-BEFORE-MIGRATION','SYNTHETIC-PAYPAL','COMPLETED','Synthetic old product',1,68,12.99,80.99,'USD')");
  await owner.query("insert into public.paypal_webhook_events(paypal_event_id,event_type,resource_id,raw_payload_json) values('SYNTHETIC-OLD-EVENT','PAYMENT.CAPTURE.COMPLETED','SYNTHETIC-PAYPAL','{}')");
  for(const f of ['20261209_01_payment_expand.sql','20261209_02_payment_rpcs.sql'])await owner.query(fs.readFileSync('supabase/migrations/'+f,'utf8'));
 }finally{await owner.end();}
 const business=new Client({host:c.host,port:c.port,database,user:'authenticator',password:c.authPassword});await business.connect();try{
  await business.query('set role service_role');assert.equal((await business.query('select rolsuper from pg_roles where rolname=current_user')).rows[0].rolsuper,false);
  const r=(await business.query('select snapshot_version,product_name,item_subtotal::text,shipping_amount::text,total_amount::text from public.orders')).rows[0];assert.equal(r.snapshot_version,null);assert.equal(r.product_name,'Synthetic old product');assert.equal(r.item_subtotal,'68.00');assert.equal(r.shipping_amount,'12.99');assert.equal(r.total_amount,'80.99');
  assert.equal((await business.query('select processing_status from public.paypal_webhook_events')).rows[0].processing_status,'processed');
  await business.query("insert into public.orders(internal_order_id,paypal_order_id,payment_status,product_name,quantity,item_subtotal,shipping_amount,total_amount,currency) values('SYNTHETIC-BEFORE-MIGRATION','SYNTHETIC-PAYPAL','COMPLETED','Synthetic old product',1,68,12.99,80.99,'USD') on conflict(paypal_order_id) do update set total_amount=excluded.total_amount");
 }finally{await business.end();}
 fs.writeFileSync('docs/reports/native-'+profileName+'-legacy-upgrade.json',JSON.stringify({database,syntheticOnly:true,unmodifiedMigrations:true,preexistingOrderPreserved:true,oldEventPreserved:true,legacyUpsertPassed:true,acceptanceSuperuser:false},null,2)+'\n');console.log('Native pre-existing synthetic order/event upgrade and old upsert passed under non-superuser business role.');
})().catch(()=>{console.error('Native synthetic migration compatibility check failed; no production connection.');process.exitCode=1;});
