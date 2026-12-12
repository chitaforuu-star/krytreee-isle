-- Admin Auth foundation. Draft for review; do not apply to production in Phase 1B.
begin;
set local lock_timeout = '5s';

-- Fail and roll back if either name already exists. This draft must never
-- silently adopt or alter a table whose current policies/grants are unknown.
create table public.admin_user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','operator','editor','viewer')),
  is_active boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now()
);
create index if not exists admin_user_roles_active_idx on public.admin_user_roles(is_active, role);
alter table public.admin_user_roles enable row level security;
revoke all privileges on table public.admin_user_roles from public, anon, authenticated;
grant select on table public.admin_user_roles to service_role;

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  target_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('login_succeeded','logout','admin_role_granted','admin_role_revoked')),
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log(created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all privileges on table public.admin_audit_log from public, anon, authenticated;
grant insert on table public.admin_audit_log to service_role;

-- Intentionally no policies: RLS denies anon/authenticated rows. The server's
-- service-role client can read role rows and append only the fixed audit events.
commit;
