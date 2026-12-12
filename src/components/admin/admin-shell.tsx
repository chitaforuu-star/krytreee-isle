"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

type Locale = "en" | "zh";
const AdminLocaleContext = createContext<Locale>("en");
export const useAdminLocale = () => useContext(AdminLocaleContext);
const localeEvent = "krytreee-admin-locale-change";
function subscribeLocale(callback: () => void) {
  window.addEventListener(localeEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(localeEvent, callback); window.removeEventListener("storage", callback); };
}
function getLocale(): Locale {
  const saved = window.localStorage.getItem("krytreee-admin-locale");
  return saved === "zh" || saved === "en" ? saved : "en";
}
const getServerLocale = (): Locale => "en";
const nav = [
  ["/admin", "Overview", "概览"],
  ["/admin/orders", "Orders", "订单"],
  ["/admin/products", "Products", "商品"],
  ["/admin/production", "Production", "制作"],
  ["/admin/shipping", "Shipping", "物流"],
  ["/admin/customers", "Customers", "客户"],
  ["/admin/finance", "Finance", "财务"],
  ["/admin/analytics", "Analytics", "分析"],
  ["/admin/marketing", "Marketing", "营销"],
  ["/admin/settings", "Settings", "设置"],
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const locale = useSyncExternalStore(subscribeLocale, getLocale, getServerLocale);
  const [menuOpen, setMenuOpen] = useState(false);

  function chooseLocale(next: Locale) {
    window.localStorage.setItem("krytreee-admin-locale", next);
    window.dispatchEvent(new Event(localeEvent));
  }

  const t = (en: string, zh: string) => locale === "zh" ? zh : en;
  const current = [...nav].reverse().find(([href]) => href === "/admin" ? path === href : path.startsWith(href));

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  return <AdminLocaleContext.Provider value={locale}><div className="admin-shell" data-locale={locale}>
    <aside className={`admin-sidebar${menuOpen ? " is-open" : ""}`} aria-label={t("Admin navigation", "后台导航")}>
      <Link className="admin-brand" href="/admin" onClick={() => setMenuOpen(false)}>
        <span className="admin-brand-mark">K</span>
        <span><strong>Krytreee</strong><small>ADMIN</small></span>
      </Link>
      <div className="admin-nav-label">{t("WORKSPACE", "工作区")}</div>
      <nav className="admin-nav">
        {nav.map(([href, en, zh], index) => <Link key={href} href={href} aria-current={current?.[0] === href ? "page" : undefined} onClick={() => setMenuOpen(false)}>
          <span className="admin-nav-index">{String(index + 1).padStart(2, "0")}</span><span>{t(en, zh)}</span>
        </Link>)}
      </nav>
      <div className="admin-sidebar-bottom"><span className="admin-dev-dot" />{t("Development preview", "开发环境预览")}</div>
    </aside>

    {menuOpen && <button className="admin-scrim" aria-label={t("Close navigation", "关闭导航")} onClick={() => setMenuOpen(false)} />}
    <div className="admin-main">
      <header className="admin-topbar">
        <button className="admin-menu-toggle" aria-label={menuOpen ? t("Close menu", "关闭菜单") : t("Open menu", "打开菜单")} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span /><span /><span /></button>
        <div className="admin-breadcrumb"><span>Krytreee Admin</span><span className="admin-crumb-sep">/</span><strong>{current ? t(current[1], current[2]) : t("Workspace", "工作区")}</strong></div>
        <div className="admin-topbar-actions">
          <span className="admin-preview-pill"><i />{t("Preview", "预览")}</span>
          <div className="admin-language" role="group" aria-label={t("Language", "语言")}>
            <button aria-pressed={locale === "en"} onClick={() => chooseLocale("en")}>EN</button><span>/</span><button aria-pressed={locale === "zh"} onClick={() => chooseLocale("zh")}>中</button>
          </div>
          <span className="admin-avatar" aria-label={t("Development user", "开发预览用户")}>K</span>
        </div>
      </header>
      <main className="admin-content">{children}</main>
      <footer className="admin-footer"><span>KRYTREEE ADMIN</span><span>{t("Phase 1A · Development only", "Phase 1A · 仅限开发环境")}</span></footer>
    </div>
  </div></AdminLocaleContext.Provider>;
}
