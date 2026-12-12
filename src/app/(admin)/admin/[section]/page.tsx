import { notFound } from "next/navigation";
import { AdminSection } from "@/components/admin/admin-pages";

const sections = new Set(["orders", "products", "production", "shipping", "customers", "finance", "analytics", "marketing", "settings"]);

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  return <AdminSection section={section} />;
}
