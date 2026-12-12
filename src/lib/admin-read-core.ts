import type { AdminAccess } from "@/lib/admin-auth-core";

export type AdminReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 401 | 403 | 404 | 503; reason: string };

export async function runAdminRead<T>(
  enabled: boolean,
  authorize: () => Promise<AdminAccess>,
  read: () => Promise<T>,
): Promise<AdminReadResult<T>> {
  if (!enabled) return { ok: false, status: 404, reason: "NOT_FOUND" };
  let access: AdminAccess;
  try {
    access = await authorize();
  } catch {
    return { ok: false, status: 503, reason: "UNAVAILABLE" };
  }
  if (!access.ok) {
    const status = access.reason === "unauthenticated" ? 401 : access.reason === "forbidden" ? 403 : 503;
    return { ok: false, status, reason: access.reason.toUpperCase() };
  }
  try {
    return { ok: true, data: await read() };
  } catch {
    return { ok: false, status: 503, reason: "UNAVAILABLE" };
  }
}

export function adminReadJson<T>(result: AdminReadResult<T>): Response {
  if (!result.ok) return Response.json({ error: result.reason }, { status: result.status, headers: { "Cache-Control": "no-store" } });
  return Response.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
