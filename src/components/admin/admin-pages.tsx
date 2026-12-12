"use client";

import Link from "next/link";
import { useAdminLocale } from "@/components/admin/admin-locale";
import type { AdminDashboardData } from "@/lib/admin-order-metrics";
import type { AdminReadResult } from "@/lib/admin-read-core";

const copy = {
  en: {
    overview: "Overview", subtitle: "A clear view of your store operations.", disconnected: "Data not connected", noData: "Connect an approved data source in a later phase to see live figures.",
    sales: "Total sales", orders: "Valid orders", pending: "Pending production", inProduction: "In production", shipping: "Awaiting shipment", trend: "Sales trend", period: "Last 30 days", noTrend: "Sales data will appear here when a data source is connected.", recent: "Recent orders", viewAll: "View all", order: "Order", customer: "Customer", date: "Date", status: "Status", total: "Total", noOrders: "No order data is connected yet.", tasks: "Items to review", noTasks: "Task data is not connected", noTasksHint: "Operational alerts will appear here after data is connected.",
    developing: "In development", notConnected: "Not connected", pageHint: "This area is part of the Admin V1 roadmap. It is not connected to live store data and has no operational actions yet.", back: "Back to overview", sections: {
      orders: ["Orders", "Review order status and details."], products: ["Products", "Manage product information and variants."], production: ["Production", "Track made-to-order work."], shipping: ["Shipping", "Coordinate dispatch and tracking."], customers: ["Customers", "Customer records and support context."], finance: ["Finance", "Review payment and settlement records."], analytics: ["Analytics", "Understand store performance."], marketing: ["Marketing", "Plan campaigns and promotions."], settings: ["Settings", "Configure your storefront."],
    } as Record<string, [string, string]>,
  },
  zh: {
    overview: "运营概览", subtitle: "清晰了解店铺运营情况。", disconnected: "数据尚未接入", noData: "后续阶段接入经批准的数据源后，此处将显示实时数据。",
    sales: "总销售额", orders: "有效订单", pending: "待制作订单", inProduction: "制作中订单", shipping: "待发货订单", trend: "销售趋势", period: "近 30 天", noTrend: "接入数据源后，销售数据将在此显示。", recent: "近期订单", viewAll: "查看全部", order: "订单", customer: "客户", date: "日期", status: "状态", total: "金额", noOrders: "尚未接入订单数据。", tasks: "待处理事项", noTasks: "尚未接入待处理事项数据", noTasksHint: "接入数据后，运营提醒将在此显示。",
    developing: "开发中", notConnected: "未接入", pageHint: "此模块属于 Admin V1 规划，目前未连接店铺实时数据，也没有可执行的运营操作。", back: "返回概览", sections: {
      orders: ["订单", "查看订单状态与详情。"], products: ["商品", "管理商品信息和规格。"], production: ["制作", "跟踪按单制作任务。"], shipping: ["物流", "协调发货和物流跟踪。"], customers: ["客户", "客户档案和服务记录。"], finance: ["财务", "查看支付和结算记录。"], analytics: ["分析", "了解店铺经营表现。"], marketing: ["营销", "规划营销活动和促销。"], settings: ["设置", "配置独立站。"],
    } as Record<string, [string, string]>,
  },
};

const overviewCopy = {
  en: { overview: "Overview", subtitle: "Verified payment and fulfillment overview.", data: "Live data · read-only", unavailable: "Dashboard data is temporarily unavailable.", noV2: "No verified V2 orders yet.", metricScope: "Verified V2 only", sales: "Verified captured sales", orders: "Verified paid orders", ready: "Ready to fulfill", review: "Needs review", shipped: "Shipped", scope: "Only V2 orders with verified captures are included. Legacy orders are excluded from these metrics.", trend: "Recent sales", recent: "Recent orders", viewAll: "View all", order: "Order", item: "Item", date: "Date", payment: "Payment", fulfillment: "Fulfillment", total: "Total", tasks: "Review queue", noTasks: "No V2 orders currently require review.", reviewCount: "Orders requiring review", empty: "No orders found.", notModeled: "Production workflow states are not stored yet." },
  zh: { overview: "运营概览", subtitle: "已验证支付与履约概览。", data: "实时数据 · 只读", unavailable: "Dashboard 数据暂时不可用。", noV2: "暂无已验证的 V2 订单。", metricScope: "仅统计已验证 V2", sales: "已验证捕获销售额", orders: "已验证已支付订单", ready: "待履约", review: "待复核", shipped: "已发货", scope: "仅统计捕获已验证的 V2 订单；历史订单不计入这些指标。", trend: "近期销售", recent: "近期订单", viewAll: "查看全部", order: "订单", item: "商品", date: "日期", payment: "支付", fulfillment: "履约", total: "金额", tasks: "复核队列", noTasks: "当前没有需要复核的 V2 订单。", reviewCount: "待复核订单", empty: "暂无订单。", notModeled: "当前数据库尚未记录制作流程状态。" },
};

function formatAdminMoney(minor: string, currency: string, locale: string) {
  const value = Number(minor) / 100;
  try { return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value); }
  catch { return `${currency} ${value.toFixed(2)}`; }
}

export function AdminOverview({ result }: { result: AdminReadResult<AdminDashboardData> }) {
  const locale = useAdminLocale();
  const zh = locale === "zh";
  const t = overviewCopy[locale];
  const data = result.ok ? result.data : null;
  const salesText = data?.salesByCurrency.length ? data.salesByCurrency.map(({ currency, minorUnits }) => formatAdminMoney(minorUnits, currency, zh ? "zh-CN" : "en-US")).join(" · ") : "—";
  const metrics = [
    [t.sales, salesText], [t.orders, String(data?.verifiedOrderCount ?? "—")], [t.ready, String(data?.readyToFulfill ?? "—")],
    [t.review, String(data?.needsReview ?? "—")], [t.shipped, String(data?.shipped ?? "—")],
  ];
  const days = new Map<string, Array<{ currency: string; minorUnits: string }>>();
  for (const point of data?.salesByDay ?? []) days.set(point.day, [...(days.get(point.day) ?? []), point]);
  const recentDays = [...days.entries()].slice(-7).reverse();
  const dateText = (value: string) => new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { dateStyle: "medium" }).format(new Date(value));
  const moneyText = (amount: string, currency: string) => {
    try { return new Intl.NumberFormat(zh ? "zh-CN" : "en-US", { style: "currency", currency }).format(Number(amount)); }
    catch { return `${currency} ${amount}`; }
  };
  return <>
    <div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ISLE <span>·</span> {locale === "zh" ? "工作区" : "WORKSPACE"}</div><h1>{t.overview}</h1><p>{t.subtitle}</p></div><span className="admin-data-state"><i />{result.ok ? t.data : (zh ? "数据不可用" : "Data unavailable")}</span></div>
    {!result.ok ? <div className="admin-data-message" role="status">{t.unavailable}</div> : <>
    <section className="admin-metric-grid" aria-label={t.overview}>{metrics.map(([label, value], index) => <article className="admin-metric" key={label}><div className="admin-metric-top"><span>{label}</span><span className="admin-metric-dot">V2</span></div><div className={`admin-metric-value${index === 0 ? " admin-metric-money" : ""}`}>{value}</div><div className="admin-metric-foot">{index === 0 ? t.scope : t.metricScope}</div></article>)}</section>
    <div className="admin-dashboard-grid">
      <section className="admin-panel admin-trend-panel"><div className="admin-panel-heading"><div><h2>{t.trend}</h2><p>{t.scope}</p></div><span className="admin-neutral-tag">V2</span></div><div className="admin-recent-sales">{recentDays.length ? recentDays.map(([day, amounts]) => <div className="admin-recent-sales-row" key={day}><time>{dateText(day)}</time><span>{amounts.map((item) => moneyText(item.minorUnits, item.currency)).join(" · ")}</span></div>) : <div className="admin-table-empty">{t.noV2}</div>}</div></section>
      <section className="admin-panel admin-tasks-panel"><div className="admin-panel-heading"><h2>{t.tasks}</h2><span className="admin-neutral-tag">{data?.needsReview ?? 0}</span></div>{data?.reviewOrders.length ? <div className="admin-review-list">{data.reviewOrders.map((order) => <Link key={order.internal_order_id} href={`/admin/orders/${encodeURIComponent(order.internal_order_id)}`}><span>{order.internal_order_id}</span><strong>{order.payment_status === "REVIEW_REQUIRED" || order.fulfillment_status === "REVIEW_REQUIRED" ? "REVIEW_REQUIRED" : "PAYMENT_CHECK"}</strong></Link>)}</div> : <div className="admin-task-empty"><span className="admin-empty-square">✓</span><strong>{t.noTasks}</strong><p>{t.notModeled}</p></div>}</section>
      <section className="admin-panel admin-orders-panel"><div className="admin-panel-heading"><div><h2>{t.recent}</h2><p>{t.data}</p></div><Link href="/admin/orders" className="admin-text-link">{t.viewAll} <span>↗</span></Link></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.order}</th><th>{t.item}</th><th>{t.date}</th><th>{t.payment}</th><th>{t.fulfillment}</th><th>{t.total}</th></tr></thead><tbody>{data?.recentOrders.length ? data.recentOrders.map((order) => <tr key={order.internal_order_id}><td><Link className="admin-order-id" href={`/admin/orders/${encodeURIComponent(order.internal_order_id)}`}>{order.internal_order_id}</Link></td><td>{order.product_name}</td><td>{dateText(order.created_at)}</td><td>{order.payment_status}</td><td>{order.fulfillment_status ?? "—"}</td><td>{moneyText(order.total_amount, order.currency)}</td></tr>) : <tr><td colSpan={6}><div className="admin-table-empty">{t.empty}</div></td></tr>}</tbody></table></div></section>
    </div>
    </>}
  </>;
}

export function AdminSection({ section }: { section: string }) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const details = t.sections[section];
  if (!details) return null;
  return <section className="admin-section-page"><div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {locale === "zh" ? "模块" : "SECTION"}</div><h1>{details[0]}</h1><p>{details[1]}</p></div><span className="admin-data-state"><i />{t.notConnected}</span></div><div className="admin-section-empty"><span className="admin-section-index">01 <i /> 10</span><span className="admin-neutral-tag">{t.developing}</span><h2>{details[0]}</h2><p>{t.pageHint}</p><Link href="/admin" className="admin-back-link">← {t.back}</Link></div></section>;
}
