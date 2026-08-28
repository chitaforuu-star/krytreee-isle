-- Payment tables are server-only. Supabase's service_role bypasses RLS and is
-- the only role used by the application's order and webhook server routes.
alter table public.orders enable row level security;
alter table public.paypal_webhook_events enable row level security;

revoke all privileges on table public.orders from public, anon, authenticated;
revoke all privileges on table public.paypal_webhook_events from public, anon, authenticated;

grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.paypal_webhook_events to service_role;
