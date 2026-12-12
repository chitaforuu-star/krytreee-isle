import { adminReadJson } from "@/lib/admin-read-core";
import { listAdminOrders } from "@/lib/admin-order-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rawPage = new URL(request.url).searchParams.get("page") ?? "1";
  if (!/^[1-9]\d{0,5}$/.test(rawPage)) {
    return Response.json({ error: "INVALID_PAGE" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page > 10000) {
    return Response.json({ error: "INVALID_PAGE" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await listAdminOrders(page);
  return adminReadJson(result);
}
