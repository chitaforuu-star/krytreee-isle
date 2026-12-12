"use server";

import { redirect } from "next/navigation";
import { createAdminAuthClient, findAdminRole, getAdminAccess, recordAdminAudit } from "@/lib/admin-auth-server";
import { isAdminPreviewEnabled } from "@/lib/admin-auth-config";
import { closeAdminSession, signInAdmin } from "@/lib/admin-auth-core";

export type AdminLoginState = { error: "invalid_credentials" | "not_authorized" | "unavailable" | null };

export async function loginAdminAction(_previous: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  if (!isAdminPreviewEnabled()) return { error: "unavailable" };
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");
  if (typeof emailValue !== "string" || typeof passwordValue !== "string") return { error: "invalid_credentials" };
  const email = emailValue.trim().toLowerCase();
  const password = passwordValue;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 1 || password.length > 256) return { error: "invalid_credentials" };

  const client = await createAdminAuthClient();
  if (!client) return { error: "unavailable" };
  const outcome = await signInAdmin(email, password, {
    signIn: async (userEmail, userPassword) => {
      const { error } = await client.auth.signInWithPassword({ email: userEmail, password: userPassword });
      return { error };
    },
    getUser: async () => {
      const { data, error } = await client.auth.getUser();
      return { user: data.user ? { id: data.user.id, app_metadata: data.user.app_metadata, user_metadata: data.user.user_metadata } : null, error };
    },
    findRole: findAdminRole,
    recordLogin: (userId) => recordAdminAudit("login_succeeded", userId),
    signOut: async () => {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },
  });

  if (outcome.ok) redirect("/admin");
  return { error: outcome.reason === "invalid_credentials" ? "invalid_credentials" : outcome.reason === "forbidden" ? "not_authorized" : "unavailable" };
}

export async function logoutAdminAction(): Promise<never> {
  const client = await createAdminAuthClient();
  if (client) {
    await closeAdminSession({
      getAccess: getAdminAccess,
      recordLogout: (userId) => recordAdminAudit("logout", userId),
      signOut: async () => { const { error } = await client.auth.signOut(); if (error) throw error; },
    });
  }
  redirect("/admin/login");
}
