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
