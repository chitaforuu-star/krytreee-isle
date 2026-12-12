/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner loads TypeScript via the repo hook. */
require('../scripts/register-ts.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {authorizeAdminIdentity,signInAdmin,closeAdminSession,adminSessionResponse}=require('../src/lib/admin-auth-core.ts');

const owner={id:'10000000-0000-4000-8000-000000000001'};
const ownerRole={role:'owner',is_active:true};

function deps(overrides={}) {
  return {
    signIn:async()=>({error:null}),
    getUser:async()=>({user:owner}),
    findRole:async()=>ownerRole,
    recordLogin:async()=>{},
    signOut:async()=>{},
    ...overrides,
  };
}

test('correct credentials are accepted only after Auth identity, active owner row, and audit write',async()=>{
  const calls=[];
  const result=await signInAdmin('owner@example.invalid','test-password',deps({
    signIn:async(email,password)=>{calls.push(['signIn',email,password]);return {error:null};},
    getUser:async()=>{calls.push(['getUser']);return {user:owner};},
    findRole:async(id)=>{calls.push(['findRole',id]);return ownerRole;},
    recordLogin:async(id)=>{calls.push(['audit',id]);},
  }));
  assert.deepEqual(result,{ok:true,userId:owner.id});
  assert.deepEqual(calls.map(x=>x[0]),['signIn','getUser','findRole','audit']);
});

test('wrong password is rejected without role lookup or session grant',async()=>{
  let roleLookups=0;
  let signOuts=0;
  const result=await signInAdmin('owner@example.invalid','wrong',deps({signIn:async()=>({error:new Error('invalid')}),findRole:async()=>{roleLookups++;return ownerRole;},signOut:async()=>{signOuts++;}}));
  assert.deepEqual(result,{ok:false,reason:'invalid_credentials'});
  assert.equal(roleLookups,0);
  assert.equal(signOuts,0);
});

test('ordinary Auth user and forged role metadata are denied and signed out',async()=>{
  let signOuts=0;
  const result=await signInAdmin('user@example.invalid','test-password',deps({
    getUser:async()=>({user:{id:owner.id,user_metadata:{role:'owner'},app_metadata:{role:'owner'}}}),
    findRole:async()=>null,
    signOut:async()=>{signOuts++;},
  }));
  assert.deepEqual(result,{ok:false,reason:'forbidden'});
  assert.equal(signOuts,1);
});

test('expired session, revoked role, and non-owner role are denied on each check',async()=>{
  const expired=await authorizeAdminIdentity(async()=>({user:null,error:{status:401,message:'expired'}}),async()=>ownerRole);
  assert.deepEqual(expired,{ok:false,reason:'unauthenticated'});
  const revoked=await authorizeAdminIdentity(async()=>({user:owner}),async()=>({role:'owner',is_active:false}));
  assert.deepEqual(revoked,{ok:false,reason:'forbidden'});
  const viewer=await authorizeAdminIdentity(async()=>({user:owner}),async()=>({role:'viewer',is_active:true}));
  assert.deepEqual(viewer,{ok:false,reason:'forbidden'});
});

test('role store failure fails closed',async()=>{
  const result=await authorizeAdminIdentity(async()=>({user:owner}),async()=>{throw new Error('store unavailable');});
  assert.deepEqual(result,{ok:false,reason:'unavailable'});
});

test('logout always clears the session, including after role revocation or audit failure',async()=>{
  let signOuts=0;
  let auditCalls=0;
  await closeAdminSession({getAccess:async()=>({ok:false,reason:'forbidden'}),recordLogout:async()=>{auditCalls++;},signOut:async()=>{signOuts++;}});
  await closeAdminSession({getAccess:async()=>({ok:true,userId:owner.id,role:'owner'}),recordLogout:async()=>{auditCalls++;throw new Error('audit down');},signOut:async()=>{signOuts++;}});
  assert.equal(auditCalls,1);
  assert.equal(signOuts,2);
});

test('admin session endpoint denies direct requests without an active owner',async()=>{
  assert.equal(adminSessionResponse({ok:false,reason:'unauthenticated'},true).status,401);
  assert.equal(adminSessionResponse({ok:false,reason:'forbidden'},true).status,403);
  assert.equal(adminSessionResponse({ok:false,reason:'unavailable'},true).status,503);
  assert.equal(adminSessionResponse({ok:true,userId:owner.id,role:'owner'},true).status,200);
  assert.equal(adminSessionResponse({ok:true,userId:owner.id,role:'owner'},false).status,404);
});
