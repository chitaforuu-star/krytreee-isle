/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner transpilation hook. */
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const load = Module._load;
Module._load = function (name, parent, main) { if (name === 'server-only') return {}; return load.call(this, name.startsWith('@/') ? path.join(process.cwd(), 'src', name.slice(2)) : name, parent, main); };
require.extensions['.ts'] = function (module, filename) { module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename); };
const { PGlite } = require('@electric-sql/pglite');
const { normalizeOrder } = require('../src/lib/payment-domain.ts');
class PgStore {
  constructor(db) { this.db = db; }
  async rpc(name, args) { const keys=Object.keys(args); const r=await this.db.query(`select public.${name}(${keys.map((k,i)=>`${k} => $${i+1}`).join(',')}) as value`,keys.map(k=> typeof args[k]==='object' && args[k]!==null ? JSON.stringify(args[k]) : args[k])); return r.rows[0].value; }
  async get(field,value) { const r=await this.db.query(`select to_jsonb(o) as value from public.orders o where ${field}=$1`,[value]); return r.rows[0] ? normalizeOrder(r.rows[0].value) : null; }
  async reserve(order) { return normalizeOrder(await this.rpc('payment_reserve',{p_order:order})); }
  async claim(id,kind,token) { const r=await this.rpc('payment_claim',{p_id:id,p_kind:kind,p_token:token}); return r ? {...r,order:normalizeOrder(r.order)} : null; }
  async apply(id,token,patch,now,event,release=true) { return normalizeOrder(await this.rpc('payment_apply',{p_id:id,p_token:token,p_patch:patch,p_event_id:event?.id??null,p_event_token:event?.token??null,p_release:release})); }
  async fact(fact) { const keys=Object.keys(fact); await this.db.query(`insert into public.payment_facts(${keys.join(',')}) values(${keys.map((_,i)=>'$'+(i+1)).join(',')}) on conflict(fact_key) do nothing`,keys.map(k=>fact[k])); }
  event(event,token) { return this.rpc('payment_receive_event',{p_event:event,p_token:token}); }
  async eventResult(id,token,status,error) { await this.rpc('payment_event_result',{p_id:id,p_token:token,p_status:status,p_error:error}); }
  async getEvent(id) { const r=await this.db.query('select * from public.paypal_webhook_events where paypal_event_id=$1',[id]); return r.rows[0]??null; }
}
async function isolatedDatabase() {
 const db=new PGlite();
 await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
 await db.exec(fs.readFileSync('supabase/schema.sql','utf8').replace('create extension if not exists pgcrypto;',''));
 for(const name of ['20261209_01_payment_expand.sql','20261209_02_payment_rpcs.sql']) await db.exec(fs.readFileSync('supabase/migrations/'+name,'utf8'));
 return db;
}
module.exports={isolatedDatabase,PgStore};
