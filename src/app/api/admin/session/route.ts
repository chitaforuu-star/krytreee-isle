import { getAdminAccess } from "@/lib/admin-auth-server";
import { adminSessionResponse } from "@/lib/admin-auth-core";
import { isAdminPreviewEnabled } from "@/lib/admin-auth-config";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isAdminPreviewEnabled()) return adminSessionResponse({ ok: false, reason: "unavailable" }, false);
  const access = await getAdminAccess();
  return adminSessionResponse(access, true);
}
