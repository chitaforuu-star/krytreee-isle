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
