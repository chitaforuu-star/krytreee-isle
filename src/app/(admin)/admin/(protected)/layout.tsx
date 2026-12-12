import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminAccess } from "@/lib/admin-auth-server";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  if (process.env.NODE_ENV !== "development") notFound();
  const access = await getAdminAccess();
  if (access.ok) return <AdminShell>{children}</AdminShell>;
  if (access.reason === "unauthenticated" || access.reason === "unavailable") redirect("/admin/login");
  notFound();
}
