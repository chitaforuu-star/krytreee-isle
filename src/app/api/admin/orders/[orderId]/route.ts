import { adminReadJson } from "@/lib/admin-read-core";
import { getAdminOrder } from "@/lib/admin-order-data";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await context.params;
  if (!orderId || orderId.length > 128) {
    return Response.json({ error: "INVALID_ORDER_ID" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await getAdminOrder(orderId);
  if (result.ok && result.data === null) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return adminReadJson(result);
}
