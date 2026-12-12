export type AdminAuthConfig = { url: string; anonKey: string };

export function getAdminAuthConfig(): AdminAuthConfig | null {
  const url = process.env.SUPABASE_URL?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  try {
    const parsed = new URL(url);
    const localHttp = process.env.NODE_ENV === "development" && parsed.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !localHttp) return null;
  } catch {
    return null;
  }
  return { url, anonKey };
}

export function isAdminPreviewEnabled(nodeEnv = process.env.NODE_ENV): boolean {
  return nodeEnv === "development";
}
