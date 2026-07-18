import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type SupabaseConfig = {
  url: string;
  serviceRoleKey: string;
};

let cachedClient:
  | {
      cacheKey: string;
      client: SupabaseClient;
    }
  | null = null;

export function getSupabaseConfig(): SupabaseConfig {
  return {
    url: process.env.SUPABASE_URL?.trim() ?? "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "",
  };
}

export function isSupabaseConfigured() {
  const config = getSupabaseConfig();
  return Boolean(config.url && config.serviceRoleKey);
}

export function getSupabaseServerClient() {
  const config = getSupabaseConfig();

  if (!config.url || !config.serviceRoleKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Supabase service credentials are missing from the environment."
      );
    }

    return null;
  }

  const cacheKey = `${config.url}:${config.serviceRoleKey}`;
  if (!cachedClient || cachedClient.cacheKey !== cacheKey) {
    cachedClient = {
      cacheKey,
      client: createClient(config.url, config.serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        global: {
          headers: {
            "X-Client-Info": "krytreee-isle-store",
          },
        },
      }),
    };
  }

  return cachedClient.client;
}
