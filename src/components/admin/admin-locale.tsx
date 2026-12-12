"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type AdminLocale = "en" | "zh";
const AdminLocaleContext = createContext<AdminLocale>("en");
const localeEvent = "krytreee-admin-locale-change";

function subscribe(callback: () => void) {
  window.addEventListener(localeEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(localeEvent, callback); window.removeEventListener("storage", callback); };
}

function snapshot(): AdminLocale {
  try {
    const value = window.localStorage.getItem("krytreee-admin-locale");
    return value === "zh" || value === "en" ? value : "en";
  } catch {
    return "en";
  }
}

export function AdminLocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, snapshot, (): AdminLocale => "en");
  useEffect(() => { document.documentElement.lang = locale === "zh" ? "zh-CN" : "en"; }, [locale]);
  return <AdminLocaleContext.Provider value={locale}>{children}</AdminLocaleContext.Provider>;
}

export function useAdminLocale() {
  return useContext(AdminLocaleContext);
}

export function AdminLanguageSwitch() {
  const locale = useAdminLocale();
  function choose(next: AdminLocale) {
    try {
      window.localStorage.setItem("krytreee-admin-locale", next);
    } catch {
      // Language switching still updates in this tab when storage is unavailable.
    }
    window.dispatchEvent(new Event(localeEvent));
  }
  return <div className="admin-language" role="group" aria-label={locale === "zh" ? "语言" : "Language"}>
    <button type="button" aria-pressed={locale === "en"} onClick={() => choose("en")}>EN</button><span>/</span><button type="button" aria-pressed={locale === "zh"} onClick={() => choose("zh")}>中</button>
  </div>;
}
