-- TEST PROJECT ONLY. Empty test database, manually verify project identity first.
-- Offline bundle; this script made no database connection. Run once, not together with source files.

-- SOURCE supabase/schema.sql
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  internal_order_id text not null unique,
  paypal_order_id text not null unique,
  capture_id text unique,
  payment_status text not null,
  product_name text not null,
  quantity integer not null,
  item_subtotal numeric(10,2) not null,
  shipping_amount numeric(10,2) not null,
  total_amount numeric(10,2) not null,
  currency text not null,
  buyer_name text,
  buyer_email text,
  shipping_address_json jsonb,
  paypal_capture_amount numeric(10,2),
  paypal_capture_currency text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_payment_status_idx on public.orders (payment_status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

create table if not exists public.paypal_webhook_events (
  id uuid primary key default gen_random_uuid(),
  paypal_event_id text not null unique,
  event_type text not null,
  resource_id text not null,
  processed_at timestamptz not null default now(),
  raw_payload_json jsonb not null
);

create index if not exists paypal_webhook_events_event_type_idx
  on public.paypal_webhook_events (event_type);
create index if not exists paypal_webhook_events_processed_at_idx
  on public.paypal_webhook_events (processed_at desc);

alter table public.orders enable row level security;
alter table public.paypal_webhook_events enable row level security;

revoke all privileges on table public.orders from public, anon, authenticated;
revoke all privileges on table public.paypal_webhook_events from public, anon, authenticated;

grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.paypal_webhook_events to service_role;


-- SOURCE supabase/migrations/20261209_01_payment_expand.sql
-- Krytreee V2 additive expansion. Does not reprice or rewrite historical orders.
-- Run only against an explicitly selected isolated database during development.
begin;
set local lock_timeout = '5s';
alter table public.orders alter column paypal_order_id drop not null;
alter table public.orders
 add column snapshot_version integer,
 add column catalog_version text,
 add column product_id text,
 add column variant_id text,
 add column sku text,
 add column variant_option text,
 add column variant_label text,
 add column unit_price numeric(10,2),
 add column shipping_first_item numeric(10,2),
 add column shipping_additional_item numeric(10,2),
 add column paypal_environment text,
 add column checkout_request_id uuid,
 add column checkout_owner_hash text,
 add column request_fingerprint text,
 add column create_request_id uuid,
 add column capture_request_id uuid,
 add column create_started_at timestamptz,
 add column capture_started_at timestamptz,
 add column approval_url text,
 add column operation_kind text,
 add column operation_token uuid,
 add column operation_lease_until timestamptz,
 add column fulfillment_status text not null default 'NOT_READY',
 add column verification_passed boolean not null default false,
 add column last_error_code text;
create unique index orders_checkout_request_uidx on public.orders(checkout_request_id) where checkout_request_id is not null;
create unique index orders_create_request_uidx on public.orders(create_request_id) where create_request_id is not null;
create unique index orders_capture_request_uidx on public.orders(capture_request_id) where capture_request_id is not null;
create index orders_variant_idx on public.orders(variant_id);
create index orders_sku_idx on public.orders(sku);
alter table public.orders add constraint orders_v2_complete_ck check (snapshot_version is null or (
 snapshot_version=2 and catalog_version is not null and product_id is not null and variant_id is not null and sku is not null
 and variant_option in ('Default','Figure Type','Color','Size') and variant_option is not null and variant_label is not null
 and unit_price is not null and unit_price>0 and unit_price<100000000 and currency='USD'
 and shipping_first_item is not null and shipping_first_item>=0 and shipping_first_item<100000000
 and shipping_additional_item is not null and shipping_additional_item>=0 and shipping_additional_item<100000000
 and quantity between 1 and 4 and item_subtotal=unit_price*quantity
 and shipping_amount=shipping_first_item+shipping_additional_item*(quantity-1)
 and total_amount=item_subtotal+shipping_amount and total_amount>0 and total_amount<100000000
 and paypal_environment in ('sandbox','live') and paypal_environment is not null
 and checkout_request_id is not null and checkout_owner_hash is not null and checkout_owner_hash ~ '^[0-9a-f]{64}$'
 and request_fingerprint is not null and request_fingerprint ~ '^[0-9a-f]{64}$'
 and create_request_id is not null and capture_request_id is not null and create_request_id<>capture_request_id
));
alter table public.orders add constraint orders_operation_ck check (
 (operation_kind is null and operation_token is null and operation_lease_until is null) or
 (operation_kind is not null and operation_kind in ('create','capture','reconcile') and operation_token is not null and operation_lease_until is not null)
);
alter table public.orders add constraint orders_fulfillment_ck check (fulfillment_status in ('NOT_READY','READY','REVIEW_REQUIRED','SHIPPED'));
create table public.payment_facts (
 fact_key text primary key,
 internal_order_id text references public.orders(internal_order_id),
 paypal_order_id text not null,
 capture_id text not null,
 amount text not null,
 currency text not null,
 capture_status text not null,
 environment text not null check (environment in ('sandbox','live')),
 reason text,
 observed_at timestamptz not null default now()
);
create index payment_facts_order_idx on public.payment_facts(paypal_order_id,environment);
create index payment_facts_capture_idx on public.payment_facts(capture_id,environment);
alter table public.paypal_webhook_events
 alter column processed_at drop not null,
 add column processing_status text not null default 'processed',
 add column received_at timestamptz not null default now(),
 add column environment text,
 add column capture_id text,
 add column event_token uuid,
 add column event_lease_until timestamptz,
 add column last_error_code text;
alter table public.paypal_webhook_events add constraint payment_events_status_ck check (processing_status in ('received','processed','retryable','review_required','ignored'));
create index payment_events_recovery_idx on public.paypal_webhook_events(processing_status,received_at);
alter table public.payment_facts enable row level security;
revoke all on public.payment_facts from public,anon,authenticated;
grant select,insert on public.payment_facts to service_role;
-- Existing table RLS/permissions are deliberately preserved.
commit;


-- SOURCE supabase/migrations/20261209_02_payment_rpcs.sql
-- V2-only guards remain compatible with old production upserts of legacy rows.
begin;
create function public.payment_snapshot_guard() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if TG_OP='DELETE' then
   if OLD.snapshot_version=2 then raise exception 'V2_SNAPSHOT_IMMUTABLE'; end if;
   return OLD;
 end if;
 if TG_OP='INSERT' and NEW.snapshot_version=2 and (NEW.payment_status<>'CREATING' or NEW.paypal_order_id is not null or NEW.capture_id is not null or NEW.fulfillment_status<>'NOT_READY' or NEW.verification_passed) then raise exception 'INVALID_INITIAL_SNAPSHOT'; end if;
 if TG_OP='UPDATE' and OLD.snapshot_version=2 then
  if (to_jsonb(NEW)-array['payment_status','capture_id','paypal_order_id','paypal_capture_amount','paypal_capture_currency','buyer_name','buyer_email','shipping_address_json','updated_at','create_started_at','capture_started_at','approval_url','operation_kind','operation_token','operation_lease_until','fulfillment_status','verification_passed','last_error_code'])
    is distinct from
     (to_jsonb(OLD)-array['payment_status','capture_id','paypal_order_id','paypal_capture_amount','paypal_capture_currency','buyer_name','buyer_email','shipping_address_json','updated_at','create_started_at','capture_started_at','approval_url','operation_kind','operation_token','operation_lease_until','fulfillment_status','verification_passed','last_error_code'])
  then raise exception 'V2_SNAPSHOT_IMMUTABLE'; end if;
  if current_setting('krytreee.payment_rpc',true) is distinct from 'on' then raise exception 'V2_STATE_REQUIRES_RPC'; end if;
  if OLD.paypal_order_id is not null and NEW.paypal_order_id is distinct from OLD.paypal_order_id then raise exception 'PAYPAL_BINDING_IMMUTABLE'; end if;
  if OLD.create_started_at is not null and NEW.create_started_at is distinct from OLD.create_started_at then raise exception 'CREATE_START_IMMUTABLE'; end if;
  if OLD.capture_started_at is not null and NEW.capture_started_at is distinct from OLD.capture_started_at then raise exception 'CAPTURE_START_IMMUTABLE'; end if;
  if OLD.capture_id is not null and NEW.capture_id is distinct from OLD.capture_id then raise exception 'CAPTURE_BINDING_IMMUTABLE'; end if;
 end if;
 if NEW.snapshot_version=2 and NEW.fulfillment_status='READY' then
  if NEW.payment_status<>'COMPLETED' or not NEW.verification_passed
   or NEW.paypal_capture_currency is distinct from NEW.currency
   or NEW.paypal_capture_amount is distinct from NEW.total_amount
   or coalesce(NEW.shipping_address_json->>'name','')=''
   or coalesce(NEW.shipping_address_json->>'address_line_1','')=''
   or coalesce(NEW.shipping_address_json->>'country_code','')=''
   or coalesce(NEW.shipping_address_json->>'admin_area_2','')=''
   or coalesce(NEW.shipping_address_json->>'postal_code','')=''
   or not exists(select 1 from public.payment_facts f where f.internal_order_id=NEW.internal_order_id
     and f.paypal_order_id=NEW.paypal_order_id and f.capture_id=NEW.capture_id and f.environment=NEW.paypal_environment
     and f.capture_status='COMPLETED' and f.currency=NEW.currency and f.amount=NEW.paypal_capture_amount::text)
  then raise exception 'FULFILLMENT_NOT_VERIFIED'; end if;
 end if;
 return NEW;
end $$;
create trigger payment_snapshot_guard before insert or update or delete on public.orders for each row execute function public.payment_snapshot_guard();
create function public.payment_fact_guard() returns trigger language plpgsql set search_path=pg_catalog as $$ begin raise exception 'PAYMENT_FACTS_APPEND_ONLY'; end $$;
create trigger payment_fact_guard before update or delete on public.payment_facts for each row execute function public.payment_fact_guard();

create function public.payment_reserve(p_order jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v public.orders%rowtype; begin
 if (p_order->>'snapshot_version')::int is distinct from 2 then raise exception 'NEW_ORDER_REQUIRES_V2'; end if;
 v:=jsonb_populate_record(null::public.orders,p_order);
 insert into public.orders (internal_order_id,paypal_order_id,capture_id,payment_status,product_name,quantity,item_subtotal,shipping_amount,total_amount,currency,paypal_capture_amount,paypal_capture_currency,buyer_name,buyer_email,shipping_address_json,created_at,updated_at,snapshot_version,catalog_version,product_id,variant_id,sku,variant_option,variant_label,unit_price,shipping_first_item,shipping_additional_item,paypal_environment,checkout_request_id,checkout_owner_hash,request_fingerprint,create_request_id,capture_request_id,fulfillment_status,verification_passed) values (v.internal_order_id,v.paypal_order_id,v.capture_id,v.payment_status,v.product_name,v.quantity,v.item_subtotal,v.shipping_amount,v.total_amount,v.currency,v.paypal_capture_amount,v.paypal_capture_currency,v.buyer_name,v.buyer_email,v.shipping_address_json,v.created_at,v.updated_at,v.snapshot_version,v.catalog_version,v.product_id,v.variant_id,v.sku,v.variant_option,v.variant_label,v.unit_price,v.shipping_first_item,v.shipping_additional_item,v.paypal_environment,v.checkout_request_id,v.checkout_owner_hash,v.request_fingerprint,v.create_request_id,v.capture_request_id,v.fulfillment_status,v.verification_passed)
 on conflict(checkout_request_id) where checkout_request_id is not null do nothing;
 select * into v from public.orders where checkout_request_id=(p_order->>'checkout_request_id')::uuid;
 return to_jsonb(v);
end $$;
create function public.payment_claim(p_id text,p_kind text,p_token uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v public.orders%rowtype; recovered boolean; begin
 if p_kind is null or p_kind not in ('create','capture','reconcile') or p_token is null then raise exception 'INVALID_OPERATION'; end if;
 select * into v from public.orders where internal_order_id=p_id for update;
 if not FOUND or (v.operation_token is not null and v.operation_lease_until>clock_timestamp()) then return null; end if;
 if p_kind='create' and (v.paypal_order_id is not null or v.payment_status not in ('CREATING','CREATE_UNKNOWN')) then return null; end if;
 if p_kind<>'create' and v.paypal_order_id is null then return null; end if;
 recovered:=v.operation_token is not null or case when p_kind='create' then v.create_started_at is not null else v.capture_started_at is not null end;
 perform set_config('krytreee.payment_rpc','on',true);
 update public.orders set operation_kind=p_kind,operation_token=p_token,operation_lease_until=clock_timestamp()+interval '60 seconds',updated_at=clock_timestamp() where internal_order_id=p_id returning * into v;
 return jsonb_build_object('order',to_jsonb(v),'recovered',recovered);
end $$;

create function public.payment_apply(p_id text,p_token uuid,p_patch jsonb,p_event_id text default null,p_event_token uuid default null,p_release boolean default true) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare v public.orders%rowtype; n public.orders%rowtype; e public.paypal_webhook_events%rowtype; begin
 if exists(select 1 from jsonb_object_keys(p_patch) k where k<>all(array['paypal_order_id','capture_id','payment_status','paypal_capture_amount','paypal_capture_currency','buyer_name','buyer_email','shipping_address_json','fulfillment_status','verification_passed','last_error_code','approval_url','create_started_at','capture_started_at','capture_request_id'])) then raise exception 'PATCH_FIELD_NOT_ALLOWED'; end if;
 select * into v from public.orders where internal_order_id=p_id for update;
 if not FOUND or p_token is null or v.operation_token is distinct from p_token or v.operation_lease_until<=clock_timestamp() then raise exception 'LEASE_LOST'; end if;
 if p_event_id is not null then
  select * into e from public.paypal_webhook_events where paypal_event_id=p_event_id for update;
  if not FOUND or p_event_token is null or e.event_token is distinct from p_event_token or e.event_lease_until<=clock_timestamp() then raise exception 'EVENT_LEASE_LOST'; end if;
  if e.resource_id is distinct from v.paypal_order_id or (v.snapshot_version=2 and e.environment is distinct from v.paypal_environment) then raise exception 'EVENT_BINDING_MISMATCH'; end if;
 end if;
 n:=jsonb_populate_record(v,p_patch);
 if v.payment_status='COMPLETED' and n.payment_status<>'COMPLETED' then raise exception 'TERMINAL_STATE'; end if;
 if v.paypal_order_id is not null and n.paypal_order_id is distinct from v.paypal_order_id then raise exception 'PAYPAL_BINDING_IMMUTABLE'; end if;
 if v.capture_request_id is not null and n.capture_request_id is distinct from v.capture_request_id then raise exception 'CAPTURE_REQUEST_IMMUTABLE'; end if;
 perform set_config('krytreee.payment_rpc','on',true);
 update public.orders set paypal_order_id=n.paypal_order_id,capture_id=n.capture_id,payment_status=n.payment_status,paypal_capture_amount=n.paypal_capture_amount,paypal_capture_currency=n.paypal_capture_currency,buyer_name=n.buyer_name,buyer_email=n.buyer_email,shipping_address_json=n.shipping_address_json,fulfillment_status=n.fulfillment_status,verification_passed=n.verification_passed,last_error_code=n.last_error_code,approval_url=n.approval_url,create_started_at=n.create_started_at,capture_started_at=n.capture_started_at,capture_request_id=n.capture_request_id,
  operation_kind=case when p_release then null else v.operation_kind end,
  operation_token=case when p_release then null else v.operation_token end,
  operation_lease_until=case when p_release then null else v.operation_lease_until end,
  updated_at=clock_timestamp() where internal_order_id=p_id returning * into v;
 if p_event_id is not null then
  update public.paypal_webhook_events set processing_status='processed',processed_at=clock_timestamp(),last_error_code=null,event_token=null,event_lease_until=null where paypal_event_id=p_event_id;
 end if;
 return to_jsonb(v);
end $$;

create function public.payment_receive_event(p_event jsonb,p_token uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare e public.paypal_webhook_events%rowtype; begin
 if p_token is null then raise exception 'EVENT_TOKEN_REQUIRED'; end if;
 insert into public.paypal_webhook_events(paypal_event_id,event_type,resource_id,capture_id,environment,processing_status,received_at,processed_at,raw_payload_json)
 values(p_event->>'paypal_event_id',p_event->>'event_type',p_event->>'resource_id',p_event->>'capture_id',p_event->>'environment','received',clock_timestamp(),null,p_event)
 on conflict(paypal_event_id) do nothing;
 select * into e from public.paypal_webhook_events where paypal_event_id=p_event->>'paypal_event_id' for update;
 -- Old events are already processed but have no environment/capture columns.
 if e.environment is null and e.processing_status='processed' then return null; end if;
 if row(e.event_type,e.resource_id,e.capture_id,e.environment) is distinct from row(p_event->>'event_type',p_event->>'resource_id',p_event->>'capture_id',p_event->>'environment') then raise exception 'EVENT_BINDING_MISMATCH'; end if;
 if e.processing_status in ('processed','ignored') or (e.event_token is not null and e.event_lease_until>clock_timestamp()) then return null; end if;
 update public.paypal_webhook_events set event_token=p_token,event_lease_until=clock_timestamp()+interval '60 seconds' where paypal_event_id=e.paypal_event_id returning * into e;
 return to_jsonb(e);
end $$;
create function public.payment_event_result(p_id text,p_token uuid,p_status text,p_error text) returns void language plpgsql security definer set search_path=pg_catalog as $$ begin
 if p_status not in ('processed','ignored','retryable','review_required') then raise exception 'INVALID_EVENT_STATUS'; end if;
 update public.paypal_webhook_events set processing_status=p_status,last_error_code=p_error,event_token=null,event_lease_until=null,processed_at=case when p_status in ('processed','ignored') then clock_timestamp() else null end
 where paypal_event_id=p_id and event_token=p_token and event_lease_until>clock_timestamp();
 if not FOUND then raise exception 'EVENT_LEASE_LOST'; end if;
end $$;
-- Permission grants are explicit because functions otherwise default to PUBLIC execute.
revoke all on function public.payment_snapshot_guard() from public,anon,authenticated;
revoke all on function public.payment_fact_guard() from public,anon,authenticated;
revoke all on function public.payment_reserve(jsonb) from public,anon,authenticated;
grant execute on function public.payment_reserve(jsonb) to service_role;
revoke all on function public.payment_claim(text,text,uuid) from public,anon,authenticated;
grant execute on function public.payment_claim(text,text,uuid) to service_role;
revoke all on function public.payment_apply(text,uuid,jsonb,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.payment_apply(text,uuid,jsonb,text,uuid,boolean) to service_role;
revoke all on function public.payment_receive_event(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.payment_receive_event(jsonb,uuid) to service_role;
revoke all on function public.payment_event_result(text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.payment_event_result(text,uuid,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
