-- Run only in the confirmed independent test project's SQL Editor after migration.
begin;
do $$
declare r record;
begin
 if to_regclass('public.payment_facts') is null then raise exception 'Missing payment facts'; end if;
 if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='orders' and column_name='variant_id') then raise exception 'Missing variant snapshot'; end if;
 for r in select oid,relname from pg_class where oid in (to_regclass('public.orders'),to_regclass('public.payment_facts'),to_regclass('public.paypal_webhook_events')) loop
  if not (select relrowsecurity from pg_class where oid=r.oid) then raise exception 'RLS missing'; end if;
  if has_table_privilege('anon',r.oid,'SELECT') or has_table_privilege('authenticated',r.oid,'SELECT') then raise exception 'Client role can read payment data'; end if;
 end loop;
 for r in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('payment_reserve','payment_claim','payment_apply','payment_receive_event','payment_event_result') loop
  if has_function_privilege('anon',r.oid,'EXECUTE') or has_function_privilege('authenticated',r.oid,'EXECUTE') or not has_function_privilege('service_role',r.oid,'EXECUTE') then raise exception 'RPC privilege mismatch'; end if;
 end loop;
 if (select count(distinct p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('payment_reserve','payment_claim','payment_apply','payment_receive_event','payment_event_result'))<>5 then raise exception 'Missing RPC'; end if;
end $$;
select 'Test structure and role checks passed; E2E still required' as result;
rollback;
