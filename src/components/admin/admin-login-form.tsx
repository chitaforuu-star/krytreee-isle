"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAdminAction, type AdminLoginState } from "@/app/(admin)/admin/actions";
import { AdminLanguageSwitch, useAdminLocale } from "@/components/admin/admin-locale";

const text = {
  en: { eyebrow: "SECURE WORKSPACE", title: "Sign in to your workspace", intro: "Krytreee Admin is restricted to approved administrators.", email: "Email address", password: "Password", submit: "Sign in", loading: "Signing in…", footer: "Access is granted by an administrator." },
  zh: { eyebrow: "安全工作区", title: "登录管理后台", intro: "Krytreee Admin 仅供已授权的管理员访问。", email: "邮箱地址", password: "密码", submit: "登录", loading: "正在登录…", footer: "后台访问权限由管理员授予。" },
};
const errors = {
  invalid_credentials: ["Email or password is incorrect.", "邮箱或密码不正确。"],
  not_authorized: ["This account does not have admin access.", "此账号没有后台访问权限。"],
  unavailable: ["Sign in is temporarily unavailable. Please try again later.", "登录服务暂时不可用，请稍后重试。"],
};

function SubmitButton() {
  const { pending } = useFormStatus();
  const locale = useAdminLocale();
  return <button className="admin-auth-submit" type="submit" disabled={pending}>{pending ? (locale === "zh" ? "正在登录…" : "Signing in…") : (locale === "zh" ? "登录" : "Sign in")}</button>;
}

export function AdminLoginForm({ initialError }: { initialError: AdminLoginState["error"] }) {
  const locale = useAdminLocale();
  const t = text[locale];
  const [state, action] = useActionState(loginAdminAction, { error: initialError });
  const message = state.error ? errors[state.error][locale === "zh" ? 1 : 0] : null;
  return <section className="admin-auth-card">
    <div className="admin-auth-card-top"><span className="admin-auth-eyebrow">{t.eyebrow}</span><AdminLanguageSwitch /></div>
    <h1>{t.title}</h1><p className="admin-auth-intro">{t.intro}</p>
    <form className="admin-auth-form" action={action}>
      <label htmlFor="admin-email">{t.email}</label><input id="admin-email" name="email" type="email" autoComplete="username" inputMode="email" required maxLength={254} />
      <label htmlFor="admin-password">{t.password}</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={256} />
      {message ? <p className="admin-auth-error" role="alert">{message}</p> : null}
      <SubmitButton />
    </form>
    <p className="admin-auth-footnote">{t.footer}</p>
  </section>;
}
