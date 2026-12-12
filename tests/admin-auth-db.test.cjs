/* eslint-disable @typescript-eslint/no-require-imports -- PGlite tests use Node's test runner. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PGlite}=require('@electric-sql/pglite');

test('admin auth migration denies normal-role table access and limits service_role to lookup/append',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values ('10000000-0000-4000-8000-000000000001');`);
    const sql=fs.readFileSync('supabase/migrations/20261212_01_admin_auth.sql','utf8');
    await db.exec(sql);
    const roles=await db.query(`select relrowsecurity from pg_class where oid='public.admin_user_roles'::regclass`);
    const audit=await db.query(`select relrowsecurity from pg_class where oid='public.admin_audit_log'::regclass`);
    assert.equal(roles.rows[0].relrowsecurity,true);
    assert.equal(audit.rows[0].relrowsecurity,true);

    await db.exec(`set role authenticated`);
    await assert.rejects(db.query(`select * from public.admin_user_roles`),/permission denied/);
    await assert.rejects(db.query(`insert into public.admin_user_roles(user_id,role) values ('10000000-0000-4000-8000-000000000001','owner')`),/permission denied/);
    await assert.rejects(db.query(`insert into public.admin_audit_log(action) values ('admin_role_granted')`),/permission denied/);
    await db.exec(`reset role; set role service_role`);
    await db.query(`select * from public.admin_user_roles`);
    await db.query(`insert into public.admin_audit_log(action) values ('login_succeeded')`);
    await assert.rejects(db.query(`insert into public.admin_user_roles(user_id,role) values ('10000000-0000-4000-8000-000000000001','owner')`),/permission denied/);
    await assert.rejects(db.query(`update public.admin_user_roles set is_active=false`),/permission denied/);
  } finally {
    await db.close();
  }
});
