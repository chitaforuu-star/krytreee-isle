export const ADMIN_ORDER_LIST_COLUMNS = [
  "internal_order_id", "payment_status", "fulfillment_status", "product_name", "quantity",
  "total_amount", "currency", "created_at", "snapshot_version", "sku", "variant_label",
].join(",");

export const ADMIN_ORDER_DETAIL_COLUMNS = [
  ADMIN_ORDER_LIST_COLUMNS, "updated_at", "paypal_environment", "verification_passed",
  "paypal_capture_amount", "paypal_capture_currency",
].join(",");

export const ADMIN_METRIC_COLUMNS = [
  "internal_order_id", "payment_status", "fulfillment_status", "product_name", "quantity", "total_amount", "currency",
  "snapshot_version", "verification_passed", "capture_id", "paypal_capture_amount",
  "paypal_capture_currency", "created_at", "sku", "variant_label",
].join(",");

export type AdminOrderRow = {
  internal_order_id: string;
  payment_status: string;
  fulfillment_status: string | null;
  product_name: string;
  quantity: number;
  total_amount: string;
  currency: string;
  created_at: string;
  updated_at?: string | null;
  snapshot_version: number | null;
  sku?: string | null;
  variant_label?: string | null;
  paypal_environment?: string | null;
  verification_passed?: boolean | null;
  paypal_capture_amount?: string | null;
  paypal_capture_currency?: string | null;
  capture_id?: string | null;
};

type VerifiedOrder = AdminOrderRow & {
  capture_id: string;
  paypal_capture_amount: string;
  paypal_capture_currency: string;
};

export type AdminDashboardData = {
  verifiedOrderCount: number;
  salesByCurrency: Array<{ currency: string; minorUnits: string }>;
  salesByDay: Array<{ day: string; currency: string; minorUnits: string }>;
  readyToFulfill: number;
  needsReview: number;
  shipped: number;
  recentOrders: AdminOrderRow[];
  reviewOrders: AdminOrderRow[];
};

function toMinorUnits(amount: string): number | null {
  if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function isVerifiedOrder(row: AdminOrderRow): row is VerifiedOrder {
  if (row.snapshot_version !== 2 || row.payment_status !== "COMPLETED" || row.verification_passed !== true) return false;
  if (!row.capture_id || !row.currency || row.currency !== row.paypal_capture_currency) return false;
  const actual = row.paypal_capture_amount;
  if (!actual || toMinorUnits(actual) === null || toMinorUnits(row.total_amount) === null) return false;
  return toMinorUnits(actual) === toMinorUnits(row.total_amount);
}

export function summarizeAdminOrders(rows: AdminOrderRow[]): Omit<AdminDashboardData, "recentOrders" | "reviewOrders"> {
  const sales = new Map<string, number>();
  const dailySales = new Map<string, number>();
  const captureCounts = new Map<string, number>();
  for (const row of rows) if (isVerifiedOrder(row)) captureCounts.set(row.capture_id, (captureCounts.get(row.capture_id) ?? 0) + 1);
  let verifiedOrderCount = 0;
  let readyToFulfill = 0;
  let needsReview = 0;
  let shipped = 0;
  for (const row of rows) {
    const verified = isVerifiedOrder(row);
    const uniqueCapture = verified && captureCounts.get(row.capture_id) === 1;
    if (uniqueCapture) {
      verifiedOrderCount += 1;
      const amount = toMinorUnits(row.paypal_capture_amount)!;
      sales.set(row.currency, (sales.get(row.currency) ?? 0) + amount);
      const day = /^\d{4}-\d{2}-\d{2}/.test(row.created_at) ? row.created_at.slice(0, 10) : null;
      if (day) {
        const key = `${day}:${row.currency}`;
        dailySales.set(key, (dailySales.get(key) ?? 0) + amount);
      }
      if (row.fulfillment_status === "READY") readyToFulfill += 1;
      if (row.fulfillment_status === "SHIPPED") shipped += 1;
    }
    if (row.snapshot_version === 2 && (row.payment_status === "REVIEW_REQUIRED" || row.fulfillment_status === "REVIEW_REQUIRED" || (row.payment_status === "COMPLETED" && row.verification_passed === true && !uniqueCapture))) needsReview += 1;
  }
  return {
    verifiedOrderCount,
    salesByCurrency: [...sales].sort(([a], [b]) => a.localeCompare(b)).map(([currency, minorUnits]) => ({ currency, minorUnits: minorUnits.toString() })),
    salesByDay: [...dailySales].sort(([a], [b]) => a.localeCompare(b)).map(([key, minorUnits]) => {
      const [day, currency] = key.split(":");
      return { day, currency, minorUnits: minorUnits.toString() };
    }),
    readyToFulfill,
    needsReview,
    shipped,
  };
}

export function findAdminReviewOrders(rows: AdminOrderRow[]): AdminOrderRow[] {
  const captureCounts = new Map<string, number>();
  for (const row of rows) if (isVerifiedOrder(row)) captureCounts.set(row.capture_id, (captureCounts.get(row.capture_id) ?? 0) + 1);
  return rows.filter((row) => row.snapshot_version === 2 && (
    row.payment_status === "REVIEW_REQUIRED" ||
    row.fulfillment_status === "REVIEW_REQUIRED" ||
    (row.payment_status === "COMPLETED" && row.verification_passed === true && (!isVerifiedOrder(row) || captureCounts.get(row.capture_id) !== 1))
  ));
}
