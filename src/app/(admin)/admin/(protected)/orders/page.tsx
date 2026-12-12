import { notFound } from "next/navigation";
import { AdminOrdersView } from "@/components/admin/admin-orders-view";
import { listAdminOrders } from "@/lib/admin-order-data";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const rawPage = params.page ?? "1";
  if (!/^[1-9]\d{0,5}$/.test(rawPage)) notFound();
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page > 10000) notFound();
  const result = await listAdminOrders(page);
  return <AdminOrdersView result={result} />;
}
