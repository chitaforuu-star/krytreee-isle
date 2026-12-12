/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner loads TypeScript via the repo hook. */
require('../scripts/register-ts.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {runAdminRead}=require('../src/lib/admin-read-core.ts');
const {ADMIN_ORDER_LIST_COLUMNS,ADMIN_ORDER_DETAIL_COLUMNS,ADMIN_METRIC_COLUMNS,summarizeAdminOrders,findAdminReviewOrders}=require('../src/lib/admin-order-metrics.ts');

const owner={ok:true,userId:'10000000-0000-4000-8000-000000000001',role:'owner'};
const verified=(overrides={})=>({internal_order_id:'order-1',payment_status:'COMPLETED',fulfillment_status:'READY',product_name:'Miniature',quantity:1,total_amount:'12.34',currency:'USD',created_at:'2026-12-12T10:00:00.000Z',snapshot_version:2,verification_passed:true,capture_id:'capture-1',paypal_capture_amount:'12.34',paypal_capture_currency:'USD',...overrides});

test('order and metric queries exclude customer personal data fields',()=>{
  for(const columns of [ADMIN_ORDER_LIST_COLUMNS,ADMIN_ORDER_DETAIL_COLUMNS,ADMIN_METRIC_COLUMNS]){
    for(const privateField of ['buyer_name','buyer_email','shipping_address_json','payer_email','shipping_country_code']) assert(!columns.split(',').includes(privateField));
  }
});

test('admin order read boundary refuses production, unauthenticated, non-owner and unavailable roles before reading',async()=>{
  let reads=0;
  const read=async()=>{reads++;return ['safe'];};
  assert.deepEqual(await runAdminRead(false,async()=>owner,read),{ok:false,status:404,reason:'NOT_FOUND'});
  assert.deepEqual(await runAdminRead(true,async()=>({ok:false,reason:'unauthenticated'}),read),{ok:false,status:401,reason:'UNAUTHENTICATED'});
  assert.deepEqual(await runAdminRead(true,async()=>({ok:false,reason:'forbidden'}),read),{ok:false,status:403,reason:'FORBIDDEN'});
  assert.deepEqual(await runAdminRead(true,async()=>({ok:false,reason:'unavailable'}),read),{ok:false,status:503,reason:'UNAVAILABLE'});
  assert.equal(reads,0);
});

test('authorized read failure fails closed without returning backend details',async()=>{
  const result=await runAdminRead(true,async()=>owner,async()=>{throw new Error('private database diagnostics');});
  assert.deepEqual(result,{ok:false,status:503,reason:'UNAVAILABLE'});
});

test('dashboard aggregates only verified captures, keeps currencies separate, and uses integer cents',()=>{
  const rows=[
    verified(),
    verified({internal_order_id:'order-2',capture_id:'capture-2',paypal_capture_amount:'2.66',total_amount:'2.66',fulfillment_status:'SHIPPED',created_at:'2026-12-11T10:00:00.000Z'}),
    verified({internal_order_id:'order-3',capture_id:'capture-3',currency:'EUR',paypal_capture_currency:'EUR',paypal_capture_amount:'3.10',total_amount:'3.10'}),
    verified({internal_order_id:'legacy',snapshot_version:null,verification_passed:null}),
    verified({internal_order_id:'mismatch',capture_id:'capture-bad',paypal_capture_amount:'99.99'}),
    verified({internal_order_id:'review',payment_status:'REVIEW_REQUIRED',fulfillment_status:'REVIEW_REQUIRED',verification_passed:false,capture_id:null}),
  ];
  const data=summarizeAdminOrders(rows);
  assert.equal(data.verifiedOrderCount,3);
  assert.deepEqual(data.salesByCurrency,[{currency:'EUR',minorUnits:'310'},{currency:'USD',minorUnits:'1500'}]);
  assert.equal(data.readyToFulfill,2);
  assert.equal(data.shipped,1);
  assert.equal(data.needsReview,2);
  assert.deepEqual(findAdminReviewOrders(rows).map(row=>row.internal_order_id),['mismatch','review']);
});

test('duplicate capture references are excluded from sales and flagged for review',()=>{
  const rows=[verified(),verified({internal_order_id:'order-duplicate'})];
  const data=summarizeAdminOrders(rows);
  assert.equal(data.verifiedOrderCount,0);
  assert.deepEqual(data.salesByCurrency,[]);
  assert.equal(data.needsReview,2);
  assert.equal(findAdminReviewOrders(rows).length,2);
});
