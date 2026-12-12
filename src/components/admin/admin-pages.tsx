"use client";

import Link from "next/link";
import { useAdminLocale } from "@/components/admin/admin-locale";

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

export function AdminOverview() {
  const locale = useAdminLocale();
  const t = copy[locale];
  const metrics = [t.sales, t.orders, t.pending, t.inProduction, t.shipping];
  return <>
    <div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ISLE <span>·</span> {locale === "zh" ? "工作区" : "WORKSPACE"}</div><h1>{t.overview}</h1><p>{t.subtitle}</p></div><span className="admin-data-state"><i />{t.disconnected}</span></div>
    <section className="admin-metric-grid" aria-label={t.overview}>{metrics.map((label) => <article className="admin-metric" key={label}><div className="admin-metric-top"><span>{label}</span><span className="admin-metric-dot">—</span></div><div className="admin-metric-value">—</div><div className="admin-metric-foot">{t.noData}</div></article>)}</section>
    <div className="admin-dashboard-grid">
      <section className="admin-panel admin-trend-panel"><div className="admin-panel-heading"><div><h2>{t.trend}</h2><p>{t.period}</p></div><span className="admin-neutral-tag">{t.notConnected}</span></div><div className="admin-chart-empty"><div className="admin-chart-lines"><span /><span /><span /><span /></div><div className="admin-empty-copy"><span className="admin-empty-dash">—</span><strong>{t.noTrend}</strong></div></div></section>
      <section className="admin-panel admin-tasks-panel"><div className="admin-panel-heading"><h2>{t.tasks}</h2><span className="admin-neutral-tag">{t.notConnected}</span></div><div className="admin-task-empty"><span className="admin-empty-square">✓</span><strong>{t.noTasks}</strong><p>{t.noTasksHint}</p></div></section>
      <section className="admin-panel admin-orders-panel"><div className="admin-panel-heading"><div><h2>{t.recent}</h2><p>{t.disconnected}</p></div><Link href="/admin/orders" className="admin-text-link">{t.viewAll} <span>↗</span></Link></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.order}</th><th>{t.customer}</th><th>{t.date}</th><th>{t.status}</th><th>{t.total}</th></tr></thead><tbody><tr><td colSpan={5}><div className="admin-table-empty"><span>—</span>{t.noOrders}</div></td></tr></tbody></table></div></section>
    </div>
  </>;
}

export function AdminSection({ section }: { section: string }) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const details = t.sections[section];
  if (!details) return null;
  return <section className="admin-section-page"><div className="admin-page-heading"><div><div className="admin-eyebrow">KRYTREEE ADMIN <span>·</span> {locale === "zh" ? "模块" : "SECTION"}</div><h1>{details[0]}</h1><p>{details[1]}</p></div><span className="admin-data-state"><i />{t.notConnected}</span></div><div className="admin-section-empty"><span className="admin-section-index">01 <i /> 10</span><span className="admin-neutral-tag">{t.developing}</span><h2>{details[0]}</h2><p>{t.pageHint}</p><Link href="/admin" className="admin-back-link">← {t.back}</Link></div></section>;
}
