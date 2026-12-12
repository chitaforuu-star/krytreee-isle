import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminAccess } from "@/lib/admin-auth-server";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { isAdminPreviewEnabled } from "@/lib/admin-auth-config";
import { runAdminRead, type AdminReadResult } from "@/lib/admin-read-core";
import {
  ADMIN_METRIC_COLUMNS,
  ADMIN_ORDER_DETAIL_COLUMNS,
  ADMIN_ORDER_LIST_COLUMNS,
  type AdminDashboardData,
  type AdminOrderRow,
  findAdminReviewOrders,
  summarizeAdminOrders,
} from "@/lib/admin-order-metrics";

export type AdminOrdersPage = { rows: AdminOrderRow[]; page: number; pageSize: number; total: number };

async function withAdminOrderRead<T>(read: (client: SupabaseClient) => Promise<T>): Promise<AdminReadResult<T>> {
  return runAdminRead(isAdminPreviewEnabled(), getAdminAccess, async () => {
    const client = getSupabaseServerClient();
    if (!client) throw new Error("ADMIN_ORDER_STORE_UNAVAILABLE");
    return read(client);
  });
}

export async function listAdminOrders(page: number, pageSize = 25): Promise<AdminReadResult<AdminOrdersPage>> {
  return withAdminOrderRead(async (client) => {
    const start = (page - 1) * pageSize;
    const { data, count, error } = await client.from("orders").select(ADMIN_ORDER_LIST_COLUMNS, { count: "exact" })
      .order("created_at", { ascending: false }).range(start, start + pageSize - 1);
    if (error) throw error;
    return { rows: (data ?? []) as unknown as AdminOrderRow[], page, pageSize, total: count ?? 0 };
  });
}

export async function getAdminOrder(orderId: string): Promise<AdminReadResult<AdminOrderRow | null>> {
  return withAdminOrderRead(async (client) => {
    const { data, error } = await client.from("orders").select(ADMIN_ORDER_DETAIL_COLUMNS)
      .eq("internal_order_id", orderId).maybeSingle();
    if (error) throw error;
    return data as unknown as AdminOrderRow | null;
  });
}

export async function getAdminDashboardData(): Promise<AdminReadResult<AdminDashboardData>> {
  return withAdminOrderRead(async (client) => {
    // A single bounded query avoids silently partial sums or unstable offset pagination.
    const { data, error } = await client.from("orders").select(ADMIN_METRIC_COLUMNS)
      .eq("snapshot_version", 2).limit(5001);
    if (error) throw error;
    const rows = (data ?? []) as unknown as AdminOrderRow[];
    if (rows.length > 5000) throw new Error("ADMIN_METRIC_ROW_CAP");
    const recent = await client.from("orders").select(ADMIN_ORDER_LIST_COLUMNS)
      .order("created_at", { ascending: false }).limit(8);
    if (recent.error) throw recent.error;
    const reviewOrders = findAdminReviewOrders(rows).slice(0, 5);
    return { ...summarizeAdminOrders(rows), recentOrders: (recent.data ?? []) as unknown as AdminOrderRow[], reviewOrders };
  });
}
