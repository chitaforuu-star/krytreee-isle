-- Production metadata and aggregate counts only. One JSON result, no customer rows.
begin isolation level repeatable read read only;
set local statement_timeout='30s';
set local lock_timeout='3s';
select jsonb_build_object(
'section_01',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select current_setting('transaction_read_only') as transaction_read_only,version() as postgres_version) r),
'section_02',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select table_name,column_name,data_type,udt_name,is_nullable,column_default,numeric_precision,numeric_scale,datetime_precision
from information_schema.columns
where table_schema='public' and table_name in ('orders','paypal_webhook_events','payment_facts')
order by table_name,ordinal_position) r),
'section_03',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select tablename,indexname,indexdef from pg_indexes
where schemaname='public' and tablename in ('orders','paypal_webhook_events','payment_facts')) r),
'section_04',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner) as owner from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('orders','paypal_webhook_events','payment_facts')) r),
'section_05',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select conrelid::regclass::text as table_name,conname,pg_get_constraintdef(oid) as definition
from pg_constraint where conrelid in (to_regclass('public.orders'),to_regclass('public.paypal_webhook_events'),to_regclass('public.payment_facts'))) r),
'section_06',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select grantee,table_name,privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name in ('orders','paypal_webhook_events','payment_facts')
order by table_name,grantee,privilege_type) r),
'section_07',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as security_definer,p.proconfig as function_settings,pg_get_userbyid(p.proowner) as owner,p.proacl,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('service_role',p.oid,'EXECUTE') as server_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public') r),
'section_08',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as orders_total from public.orders) r),
'section_09',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select case when payment_status ~ '^[A-Z_]{1,40}$' then payment_status else 'OTHER_STATUS_REDACTED' end as payment_status,count(*) as order_count from public.orders group by 1) r),
'section_10',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as webhook_total from public.paypal_webhook_events) r),
'section_11',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select case when payment_status ~ '^[A-Z_]{1,40}$' then payment_status else 'OTHER_STATUS_REDACTED' end as payment_status,
 count(*) as orders,
 count(*) filter(where capture_id is not null) as with_capture_reference,
 count(*) filter(where shipping_address_json is null) as missing_address_json
from public.orders group by 1) r),
'section_12',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) filter(where internal_order_id is null or btrim(internal_order_id)='') as invalid_internal_identity,
 count(*) filter(where paypal_order_id is null or btrim(paypal_order_id)='') as invalid_paypal_identity,
 count(*) filter(where quantity is null or quantity<1 or quantity>4) as quantity_outside_current_range,
 count(*) filter(where item_subtotal+shipping_amount is distinct from total_amount) as amount_formula_mismatch,
 count(*) filter(where currency<>'USD') as non_usd_orders,
 count(*) filter(where payment_status='COMPLETED' and capture_id is null) as completed_missing_capture,
 count(*) filter(where paypal_capture_amount is not null and paypal_capture_amount is distinct from total_amount) as observed_amount_mismatch,
 count(*) filter(where paypal_capture_currency is not null and paypal_capture_currency is distinct from currency) as observed_currency_mismatch
from public.orders) r),
'section_13',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as duplicate_internal_identity_groups from (select internal_order_id from public.orders where internal_order_id is not null group by internal_order_id having count(*)>1) s) r),
'section_14',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as duplicate_paypal_identity_groups from (select paypal_order_id from public.orders where paypal_order_id is not null group by paypal_order_id having count(*)>1) s) r),
'section_15',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as duplicate_capture_groups from (select capture_id from public.orders where capture_id is not null group by capture_id having count(*)>1) s) r),
'section_16',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select count(*) as duplicate_webhook_identity_groups from (select paypal_event_id from public.paypal_webhook_events group by paypal_event_id having count(*)>1) s) r),
'section_17',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
where schemaname='public' and tablename in ('orders','paypal_webhook_events','payment_facts')) r),
'section_18',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select c.relname as table_name,t.tgname,t.tgenabled,p.proname as function_name
from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid
where not t.tgisinternal and t.tgrelid in (to_regclass('public.orders'),to_regclass('public.paypal_webhook_events'),to_regclass('public.payment_facts'))) r),
'section_19',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (with planned(table_name,column_name) as (values ('orders','snapshot_version'),('orders','catalog_version'),('orders','product_id'),('orders','variant_id'),('orders','sku'),('orders','variant_option'),('orders','variant_label'),('orders','unit_price'),('orders','shipping_first_item'),('orders','shipping_additional_item'),('orders','paypal_environment'),('orders','checkout_request_id'),('orders','checkout_owner_hash'),('orders','request_fingerprint'),('orders','create_request_id'),('orders','capture_request_id'),('orders','create_started_at'),('orders','capture_started_at'),('orders','approval_url'),('orders','operation_kind'),('orders','operation_token'),('orders','operation_lease_until'),('orders','fulfillment_status'),('orders','verification_passed'),('orders','last_error_code'),('paypal_webhook_events','processing_status'),('paypal_webhook_events','received_at'),('paypal_webhook_events','environment'),('paypal_webhook_events','capture_id'),('paypal_webhook_events','event_token'),('paypal_webhook_events','event_lease_until'),('paypal_webhook_events','last_error_code'))
select p.table_name,p.column_name,case when c.column_name is null then 'WILL_ADD' else 'ALREADY_EXISTS_REVIEW_REQUIRED' end as migration_action
from planned p left join information_schema.columns c on c.table_schema='public' and c.table_name=p.table_name and c.column_name=p.column_name order by 1,2) r),
'section_20',
(select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (select c.relname as existing_planned_object from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and (c.relname='payment_facts' or c.relname like 'orders_%request_uidx' or c.relname='payment_events_recovery_idx')) r)) as readonly_audit;
rollback;
