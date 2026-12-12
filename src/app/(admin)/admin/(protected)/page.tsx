import { AdminOverview } from "@/components/admin/admin-pages";
import { getAdminDashboardData } from "@/lib/admin-order-data";

export default async function AdminHomePage() {
  const result = await getAdminDashboardData();
  return <AdminOverview result={result} />;
}
