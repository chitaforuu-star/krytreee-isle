# Admin Auth foundation (Phase 1B)

This phase keeps `/admin` closed outside `NODE_ENV=development`. It does not
apply the SQL migration, create an Auth user, or connect order/customer data.

## Environment variable names

- `SUPABASE_URL` — existing server-side project URL.
- `SUPABASE_ANON_KEY` — Supabase Auth SSR client key; read on the server only.
- `SUPABASE_SERVICE_ROLE_KEY` — existing server-only key used only to read the
  role row and append the allow-listed audit event. Never prefix it with
  `NEXT_PUBLIC_` or import it into a Client Component.

No values are included here. The site's `NODE_ENV` must be `development` for
the preview routes. Production environment variables were not changed.

## Migration outline

Draft: `supabase/migrations/20261212_01_admin_auth.sql`. It creates
`admin_user_roles` and `admin_audit_log`, enables RLS, revokes all access from
`public`, `anon`, and `authenticated`, then gives `service_role` SELECT-only
access to roles and INSERT-only access to fixed audit events. There are no
RLS policies for ordinary users, so access is denied by default. The app has
no role grant/update action. The migration was not run in any database.

The migration uses plain `CREATE TABLE`, so it fails and rolls back if either
admin table name is already present. It does not alter payment tables, payment
RPCs, their grants, or their RLS policies. It does not change consumer Auth
settings.

## First owner setup (manual, only after a separately reviewed migration)

1. Confirm the Dashboard project reference is the Krytreee project. In Auth →
   Users, create or invite the administrator. This site has no sign-up page.
   Do not change project-wide sign-up settings until the consumer site's Auth
   dependency and the effect of that setting have been reviewed. Admin access
   is controlled by the server-side role table.
2. Record the Auth user's UUID from the Dashboard. Do not put their email or
   password in source control, SQL history, application logs, or this chat.
3. After a separate approval, review and apply this admin-only migration in the
   selected environment. Do not apply it to production without explicit
   confirmation.
4. As the database owner, replace the UUID placeholder below and run the
   bootstrap transaction in the same project. The UUID must identify the user
   created in step 1. The initial grantor is NULL because there is no prior
   owner; the grant event is still recorded.

   ```sql
   begin;
   insert into public.admin_user_roles (user_id, role, is_active, granted_by)
   values ('<AUTH_USER_UUID>'::uuid, 'owner', true, null);
   insert into public.admin_audit_log (actor_user_id, target_user_id, action)
   values (null, '<AUTH_USER_UUID>'::uuid, 'admin_role_granted');
   commit;
   ```

5. Configure local `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY` using values from the same approved project.
   Keep the service-role key server-side and out of source control.
6. Run `npm run dev` and visit `/admin/login`. Verify an ordinary Auth user is
   denied and the owner can access `/api/admin/session` only in the approved
   environment.

There is deliberately no client-visible operation that inserts or changes
`admin_user_roles`. Auth `user_metadata` and `app_metadata` are not used for
authorization. V1 accepts only an active database role of `owner`; the other
role names are reserved for later phases.

## Role revocation

Use a reviewed database-owner transaction: set the target row `is_active=false`
and append an `admin_role_revoked` audit row with the same target UUID. The app
checks the role row on every protected request, so a revoked role is denied on
the next server authorization check. No session role claim is trusted or cached.

```sql
begin;
update public.admin_user_roles
set is_active = false
where user_id = '<AUTH_USER_UUID>'::uuid;
insert into public.admin_audit_log (actor_user_id, target_user_id, action)
values (null, '<AUTH_USER_UUID>'::uuid, 'admin_role_revoked');
commit;
```

For a non-bootstrap revocation, set `actor_user_id` to the revoking owner's
Auth UUID. Confirm exactly one role row was updated before committing.

## Rollback

No rollback has been executed. If the draft was applied in an isolated
environment and must be removed, first disable all admin role rows and stop the
admin application, then export audit rows if they are needed for the test
record. Only after confirming that no role or audit data must be retained, run
this reviewed transaction as the database owner:

```sql
begin;
drop table public.admin_audit_log;
drop table public.admin_user_roles;
commit;
```

If role or audit data must be retained, do not drop these tables. Keep them
inert with all roles inactive and no application access, and remove the admin
application code separately. This rollback touches only the two admin tables.

## Current integration limits

The SQL is only a draft and real Supabase Auth has not been exercised. Until the
migration is reviewed/applied in an isolated test database and an owner is
provisioned there, valid credentials cannot complete login in this preview.
The automated tests use injected auth/role fakes and PGlite to test denial
rules; they do not prove the hosted Auth service or production schema.
