import { AdminOrderDetailView } from "@/components/admin/admin-orders-view";
import { getAdminOrder } from "@/lib/admin-order-data";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const result = !orderId || orderId.length > 128
    ? { ok: false as const, status: 404 as const, reason: "NOT_FOUND" }
    : await getAdminOrder(orderId);
  return <AdminOrderDetailView result={result} />;
}
