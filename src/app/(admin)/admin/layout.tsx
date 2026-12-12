import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminLocaleProvider } from "@/components/admin/admin-locale";
import "@/app/admin.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Krytreee Admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AdminLocaleProvider>{children}</AdminLocaleProvider>;
}
