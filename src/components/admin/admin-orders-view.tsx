"use client";

import Link from "next/link";
import { useAdminLocale } from "@/components/admin/admin-locale";
import type { AdminReadResult } from "@/lib/admin-read-core";
import type { AdminOrderRow } from "@/lib/admin-order-metrics";
import type { AdminOrdersPage } from "@/lib/admin-order-data";

const copy = {
  en: { title: "Orders", subtitle: "Read-only view of order and payment status.", state: "Live data · read-only", order: "Order", item: "Item", created: "Created", payment: "Payment", fulfillment: "Fulfillment", total: "Total", empty: "No orders found.", unavailable: "Order data is temporarily unavailable.", back: "Orders", previous: "Previous", next: "Next", page: "Page", detail: "Order details", quantity: "Quantity", currency: "Currency", environment: "Payment environment", capture: "Verified capture", legacy: "Legacy order: capture verification fields are unavailable.", unverified: "Capture has not passed verification.", v2: "V2 payment verification", notFound: "Order not found." },
  zh: { title: "订单", subtitle: "只读查看订单及支付状态。", state: "实时数据 · 只读", order: "订单", item: "商品", created: "创建时间", payment: "支付", fulfillment: "履约", total: "金额", empty: "暂无订单。", unavailable: "订单数据暂时不可用。", back: "订单列表", previous: "上一页", next: "下一页", page: "页", detail: "订单详情", quantity: "数量", currency: "币种", environment: "支付环境", capture: "已验证捕获", legacy: "历史订单：没有支付验证字段。", unverified: "捕获记录尚未通过验证。", v2: "V2 支付验证", notFound: "未找到该订单。" },
};

function money(amount: string, currency: string, locale: string) {
  try { return new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(amount)); }
  catch { return `${currency} ${amount}`; }
}

function date(value: string, locale: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(parsed);
}

function State({ result, zh }: { result: AdminReadResult<unknown>; zh: boolean }) {
  if (result.ok) return null;
  return <div className="admin-data-message" role="status">{zh ? "订单数据暂时不可用。" : "Order data is temporarily unavailable."}</div>;
}

export function AdminOrdersView({ result }: { result: AdminReadResult<AdminOrdersPage> }) {
  const locale = useAdminLocale();
  const zh = locale === "zh";
  const t = copy[locale];
  const pageData = result.ok ? result.data : null;
  return <section className="admin-section-page">
    <div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {zh ? "运营" : "OPERATIONS"}</div><h1>{t.title}</h1><p>{t.subtitle}</p></div><span className="admin-data-state"><i />{t.state}</span></div>
    {!result.ok ? <State result={result} zh={zh} /> : pageData?.rows.length === 0 ? <div className="admin-section-empty"><span className="admin-empty-square">—</span><strong>{t.empty}</strong></div> : <>
      <div className="admin-panel"><div className="admin-table-wrap"><table className="admin-table admin-orders-table"><thead><tr><th>{t.order}</th><th>{t.item}</th><th>{t.created}</th><th>{t.payment}</th><th>{t.fulfillment}</th><th>{t.total}</th></tr></thead><tbody>{pageData?.rows.map((order) => <tr key={order.internal_order_id}>
        <td><Link href={`/admin/orders/${encodeURIComponent(order.internal_order_id)}`} className="admin-order-id">{order.internal_order_id}</Link></td>
        <td><strong>{order.product_name}</strong><small>{[order.sku, order.variant_label].filter(Boolean).join(" · ")}</small></td>
        <td>{date(order.created_at, zh ? "zh-CN" : "en-US")}</td><td>{order.payment_status}</td><td>{order.fulfillment_status ?? "—"}</td><td>{money(order.total_amount, order.currency, zh ? "zh-CN" : "en-US")}</td>
      </tr>)}</tbody></table></div></div>
      <nav className="admin-pagination" aria-label={zh ? "订单分页" : "Order pagination"}>
        {pageData!.page <= 1 ? <span aria-disabled="true">{t.previous}</span> : <Link href={`/admin/orders?page=${pageData!.page - 1}`}>{t.previous}</Link>}
        <span>{t.page} {pageData!.page} / {Math.max(1, Math.ceil(pageData!.total / pageData!.pageSize))}</span>
        {pageData!.page * pageData!.pageSize >= pageData!.total ? <span aria-disabled="true">{t.next}</span> : <Link href={`/admin/orders?page=${pageData!.page + 1}`}>{t.next}</Link>}
      </nav>
    </>}
  </section>;
}

export function AdminOrderDetailView({ result }: { result: AdminReadResult<AdminOrderRow | null> }) {
  const locale = useAdminLocale();
  const zh = locale === "zh";
  const t = copy[locale];
  if (!result.ok) return <section className="admin-section-page"><div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {t.detail}</div><h1>{t.detail}</h1></div></div><State result={result} zh={zh} /></section>;
  if (!result.data) return <section className="admin-section-page"><div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {t.detail}</div><h1>{t.notFound}</h1><Link className="admin-back-link" href="/admin/orders">← {t.back}</Link></div></div></section>;
  const order = result.data;
  const verified = order.snapshot_version === 2 && order.verification_passed === true;
  const verificationNote = order.snapshot_version === 2 ? verified ? t.v2 : t.unverified : t.legacy;
  const fields: Array<[string, string]> = [
    [t.item, `${order.product_name}${order.sku ? ` · ${order.sku}` : ""}${order.variant_label ? ` · ${order.variant_label}` : ""}`],
    [t.quantity, String(order.quantity)], [t.created, date(order.created_at, zh ? "zh-CN" : "en-US")],
    [t.payment, order.payment_status], [t.fulfillment, order.fulfillment_status ?? "—"],
    [t.total, money(order.total_amount, order.currency, zh ? "zh-CN" : "en-US")],
    [t.currency, order.currency], [t.environment, order.paypal_environment ?? "—"],
    [t.capture, verified && order.paypal_capture_amount && order.paypal_capture_currency ? money(order.paypal_capture_amount, order.paypal_capture_currency, zh ? "zh-CN" : "en-US") : verificationNote],
  ];
  return <section className="admin-section-page">
    <div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {t.detail}</div><h1>{order.internal_order_id}</h1><p>{verificationNote}</p><Link className="admin-back-link" href="/admin/orders">← {t.back}</Link></div><span className="admin-data-state"><i />{t.state}</span></div>
    <dl className="admin-order-detail-grid">{fields.map(([label, value]) => <div className="admin-order-detail-field" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>;
}
