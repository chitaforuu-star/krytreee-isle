import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminAccess } from "@/lib/admin-auth-server";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const access = await getAdminAccess();
  if (access.ok) redirect("/admin");
  const { reason } = await searchParams;
  const initialError = reason === "temporarily_unavailable" || access.reason === "unavailable" ? "unavailable" : null;
  return <main className="admin-auth-page"><header className="admin-auth-top"><Link href="/admin" className="admin-brand"><span className="admin-brand-mark">K</span><span><strong>Krytreee</strong><small>ADMIN</small></span></Link></header><AdminLoginForm initialError={initialError} /><footer className="admin-auth-footer">KRYTREEE ADMIN <span>·</span> DEVELOPMENT PREVIEW</footer></main>;
}
