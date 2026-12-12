export const ADMIN_ROLES = ["owner", "operator", "editor", "viewer"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export type AuthUserIdentity = {
  id: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export type AdminAccess =
  | { ok: true; userId: string; role: "owner" }
  | { ok: false; reason: "unauthenticated" | "forbidden" | "unavailable" };

export type AuthLookup = {
  user: AuthUserIdentity | null;
  error?: unknown;
};

export type RoleLookup = {
  role: string;
  is_active: boolean;
} | null;

export async function authorizeAdminIdentity(
  getUser: () => Promise<AuthLookup>,
  findRole: (userId: string) => Promise<RoleLookup>,
): Promise<AdminAccess> {
  let identity: AuthLookup;
  try {
    identity = await getUser();
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  if (identity.error) {
    const status = typeof identity.error === "object" && identity.error !== null && "status" in identity.error ? (identity.error as { status?: unknown }).status : undefined;
    if (status === 401) return { ok: false, reason: "unauthenticated" };
    return { ok: false, reason: "unavailable" };
  }
  if (!identity.user?.id) return { ok: false, reason: "unauthenticated" };

  let role: RoleLookup;
  try {
    role = await findRole(identity.user.id);
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  if (!role || !role.is_active || !ADMIN_ROLES.includes(role.role as AdminRole)) {
    return { ok: false, reason: "forbidden" };
  }

  if (role.role !== "owner") return { ok: false, reason: "forbidden" };
  return { ok: true, userId: identity.user.id, role: "owner" };
}

export type SignInDependencies = {
  signIn: (email: string, password: string) => Promise<{ error: unknown | null }>;
  getUser: () => Promise<AuthLookup>;
  findRole: (userId: string) => Promise<RoleLookup>;
  recordLogin: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export async function signInAdmin(
  email: string,
  password: string,
  dependencies: SignInDependencies,
): Promise<{ ok: true; userId: string } | { ok: false; reason: "invalid_credentials" | "forbidden" | "unavailable" }> {
  let signIn: { error: unknown | null };
  try {
    signIn = await dependencies.signIn(email, password);
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  if (signIn.error) return { ok: false, reason: "invalid_credentials" };

  const access = await authorizeAdminIdentity(dependencies.getUser, dependencies.findRole);
  if (!access.ok) {
    await dependencies.signOut().catch(() => undefined);
    return { ok: false, reason: access.reason === "unauthenticated" ? "invalid_credentials" : access.reason };
  }

  try {
    await dependencies.recordLogin(access.userId);
  } catch {
    await dependencies.signOut().catch(() => undefined);
    return { ok: false, reason: "unavailable" };
  }

  return { ok: true, userId: access.userId };
}

export async function closeAdminSession(dependencies: {
  getAccess: () => Promise<AdminAccess>;
  recordLogout: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
}): Promise<void> {
  try {
    const access = await dependencies.getAccess();
    if (access.ok) await dependencies.recordLogout(access.userId).catch(() => undefined);
  } catch {
    // Signing out must still succeed if access or audit storage is unavailable.
  }
  await dependencies.signOut().catch(() => undefined);
}

export function adminSessionResponse(access: AdminAccess, enabled: boolean): Response {
  if (!enabled) return Response.json({ error: "NOT_FOUND" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!access.ok) {
    const status = access.reason === "unauthenticated" ? 401 : access.reason === "forbidden" ? 403 : 503;
    return Response.json({ error: access.reason.toUpperCase() }, { status, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ authenticated: true, role: access.role }, { headers: { "Cache-Control": "no-store" } });
}
