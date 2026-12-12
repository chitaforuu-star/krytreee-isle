import "server-only";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PaymentError, type Environment } from "./payment-domain";
import { PaymentEngine } from "./payment-engine";
import { LocalPaymentStore } from "./payment-local-store";
import { SupabasePaymentStore } from "./payment-supabase-store";
import { PaypalGateway } from "./paypal-gateway";

export function paymentConfig() {
  const mode = process.env.PAYMENT_MODE ?? "off";
  if (process.env.VERCEL_ENV === "preview" && mode !== "sandbox") throw new PaymentError("PREVIEW_REQUIRES_SANDBOX", 503);
  if (mode !== "sandbox" && mode !== "live") throw new PaymentError("ORDERING_NOT_OPEN", 503);
  if (mode === "live" && (process.env.PAYMENT_LIVE_RELEASE_APPROVED !== "true" || process.env.PAYMENT_POLICIES_APPROVED !== "true")) throw new PaymentError("LIVE_RELEASE_NOT_APPROVED", 503);
  const prefix = mode === "sandbox" ? "PAYMENTS_SANDBOX_" : "PAYPAL_";
  const clientId = process.env[prefix + "CLIENT_ID"]?.trim();
  const secret = process.env[prefix + "CLIENT_SECRET"]?.trim();
  const merchantId = process.env[prefix + "MERCHANT_ID"]?.trim();
  const webhookId = process.env[prefix + "WEBHOOK_ID"]?.trim();
  const countries = (process.env.PAYMENT_SHIPPING_COUNTRIES ?? "").split(",").map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c));
  if (!clientId || !secret || !merchantId || !webhookId || !countries.length) throw new PaymentError("PAYMENT_CONFIGURATION_INCOMPLETE", 503);
  if (mode === "sandbox" && (clientId === process.env.PAYPAL_CLIENT_ID?.trim() || secret === process.env.PAYPAL_CLIENT_SECRET?.trim())) throw new PaymentError("PRODUCTION_CREDENTIAL_REUSE_BLOCKED", 503);
  return { environment: mode as Environment, clientId, secret, merchantId, webhookId, countries };
}
export function paymentAvailability() {
  try { if (process.env.PAYMENT_CREATE_ENABLED !== "true") return { available: false, environment: "sandbox" as const }; const { gateway } = paymentRuntime(); return { available: true, environment: gateway.environment }; }
  catch { return { available: false, environment: "sandbox" as const }; }
}
export type PaymentAvailabilityDiagnosticCategory = "CREATE_DISABLED" | "LIVE_APPROVAL_BLOCKED" | "PAYPAL_CONFIG_MISSING" | "SUPABASE_CONFIG_MISSING" | "CONFIG_VALIDATION_FAILED" | "RUNTIME_INIT_FAILED";
export function paymentAvailabilityDiagnostic() {
  if (process.env.PAYMENT_CREATE_ENABLED !== "true") return { available: false, environment: "sandbox" as const, category: "CREATE_DISABLED" as const };
  try {
    const { gateway } = paymentRuntime();
    return { available: true, environment: gateway.environment, category: null };
  } catch (error) {
    const code = error instanceof PaymentError ? error.code : null;
    if (code === "PAYMENT_CONFIGURATION_INCOMPLETE" && (process.env.PAYMENT_MODE === "live" || process.env.PAYMENT_MODE === "sandbox")) {
      const prefix = process.env.PAYMENT_MODE === "live" ? "PAYPAL_" : "PAYMENTS_SANDBOX_";
      const paypalFields = ["CLIENT_ID", "CLIENT_SECRET", "MERCHANT_ID", "WEBHOOK_ID"];
      if (paypalFields.some((field) => !process.env[prefix + field]?.trim())) return { available: false, environment: "sandbox" as const, category: "PAYPAL_CONFIG_MISSING" as const };
    }
    const category: PaymentAvailabilityDiagnosticCategory = code === "LIVE_RELEASE_NOT_APPROVED" ? "LIVE_APPROVAL_BLOCKED"
      : code === "ISOLATED_DATABASE_NOT_CONFIGURED" ? "SUPABASE_CONFIG_MISSING"
      : code === "PAYMENT_CONFIGURATION_INCOMPLETE" ? "CONFIG_VALIDATION_FAILED"
      : code === "ORDERING_NOT_OPEN" || code === "PREVIEW_REQUIRES_SANDBOX" ? "CONFIG_VALIDATION_FAILED"
      : "RUNTIME_INIT_FAILED";
    return { available: false, environment: "sandbox" as const, category };
  }
}
export function paymentRuntime() {
  const config = paymentConfig();
  let store;
  if (config.environment === "sandbox" && process.env.PAYMENT_DATABASE_MODE === "local" && process.env.NODE_ENV !== "production") {
    store = new LocalPaymentStore(path.join(process.cwd(), ".data", "sandbox-payments.json"));
  } else {
    const sandbox = config.environment === "sandbox";
    const url = process.env[sandbox ? "PAYMENTS_TEST_SUPABASE_URL" : "SUPABASE_URL"]?.trim();
    const key = process.env[sandbox ? "PAYMENTS_TEST_SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_SERVICE_ROLE_KEY"]?.trim();
    if (!url || !key || (sandbox && (url === process.env.SUPABASE_URL?.trim() || process.env.PAYMENTS_TEST_DATABASE_CONFIRMED !== "true"))) throw new PaymentError("ISOLATED_DATABASE_NOT_CONFIGURED", 503);
    if (sandbox && process.env.PAYMENTS_TEST_RUNTIME === "native-loopback" && (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV || ({"native-test-a":"http://127.0.0.1:55441/","native-test-a-pg17":"http://127.0.0.1:55451/"} as Record<string,string>)[process.env.PAYMENTS_TEST_PROJECT_REF ?? ""] !== new URL(url).href)) throw new PaymentError("NATIVE_TEST_ENDPOINT_NOT_ALLOWED", 503);
    if (sandbox && new URL(url).protocol !== "https:" && process.env.PAYMENTS_TEST_RUNTIME !== "native-loopback") throw new PaymentError("NATIVE_TEST_OPT_IN_REQUIRED", 503);
    if (sandbox && (key === process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || (process.env.SUPABASE_URL && new URL(url).hostname === new URL(process.env.SUPABASE_URL).hostname))) throw new PaymentError("PRODUCTION_DATABASE_REUSE_BLOCKED", 503);
    if (sandbox && process.env.VERCEL_ENV === "preview" && (!/^[a-z0-9]+$/.test(process.env.PAYMENTS_TEST_PROJECT_REF ?? "") || new URL(url).origin !== `https://${process.env.PAYMENTS_TEST_PROJECT_REF}.supabase.co`)) throw new PaymentError("TEST_PROJECT_IDENTITY_MISMATCH", 503);
    store = new SupabasePaymentStore(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
  }
  const gateway = new PaypalGateway(config.environment, config.merchantId, config.clientId, config.secret, config.webhookId);
  return { engine: new PaymentEngine(store, gateway, config.countries), gateway, store };
}
