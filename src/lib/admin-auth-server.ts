import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { authorizeAdminIdentity, type AdminAccess, type AuthLookup, type RoleLookup } from "@/lib/admin-auth-core";
import { getAdminAuthConfig } from "@/lib/admin-auth-config";

export async function createAdminAuthClient() {
  const config = getAdminAuthConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              path: "/",
            });
          }
        } catch {
          // Server Components cannot write cookies; proxy.ts handles refresh writes.
        }
      },
    },
  });
}

export async function findAdminRole(userId: string): Promise<RoleLookup> {
  const client = getSupabaseServerClient();
  if (!client) throw new Error("ADMIN_ROLE_STORE_UNAVAILABLE");
  const { data, error } = await client
    .from("admin_user_roles")
    .select("role,is_active")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("ADMIN_ROLE_STORE_UNAVAILABLE");
  return data as RoleLookup;
}

export async function recordAdminAudit(action: "login_succeeded" | "logout", actorUserId: string) {
  const client = getSupabaseServerClient();
  if (!client) throw new Error("ADMIN_AUDIT_STORE_UNAVAILABLE");
  const { error } = await client.from("admin_audit_log").insert({ action, actor_user_id: actorUserId });
  if (error) throw new Error("ADMIN_AUDIT_STORE_UNAVAILABLE");
}

export async function getAdminAccess(): Promise<AdminAccess> {
  const client = await createAdminAuthClient();
  if (!client) return { ok: false, reason: "unavailable" };
  let identity: AuthLookup;
  try {
    const { data, error } = await client.auth.getUser();
    identity = { user: data.user ? { id: data.user.id, app_metadata: data.user.app_metadata, user_metadata: data.user.user_metadata } : null, error };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  return authorizeAdminIdentity(async () => identity, findAdminRole);
}
