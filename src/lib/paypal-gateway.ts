import { PaymentError, type ProviderDetails, type Environment } from "./payment-domain";
import type { PaymentGateway } from "./payment-engine";
import type { paypalBody } from "./payment-domain";

export class PaypalGateway implements PaymentGateway {
  private base: string;
  constructor(public environment: Environment, public merchantId: string, private clientId: string, private secret: string, private webhookId: string, private fetcher: typeof fetch = fetch) {
    this.base = environment === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
  }
  private async request(url: string, init: RequestInit) {
    const response = await this.fetcher(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new PaymentError("PAYPAL_PROVIDER_UNAVAILABLE", 503);
    return data;
  }
  private async token(): Promise<string> {
    const data = await this.request(this.base + "/v1/oauth2/token", { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
    if (typeof data.access_token !== "string") throw new PaymentError("PAYPAL_AUTHENTICATION_FAILED", 503);
    return data.access_token;
  }
  private async api(path: string, method: string, body?: unknown, requestId?: string): Promise<ProviderDetails> {
    const token = await this.token();
    return this.request(this.base + path, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation", ...(requestId ? { "PayPal-Request-Id": requestId } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  }
  create(body: ReturnType<typeof paypalBody>, requestId: string) { return this.api("/v2/checkout/orders", "POST", body, requestId); }
  get(id: string) { return this.api(`/v2/checkout/orders/${encodeURIComponent(id)}`, "GET"); }
  capture(id: string, requestId: string) { return this.api(`/v2/checkout/orders/${encodeURIComponent(id)}/capture`, "POST", {}, requestId); }
  async verify(event: unknown, headers: Headers) {
    if (!this.webhookId) throw new PaymentError("WEBHOOK_NOT_CONFIGURED", 503);
    const required = ["paypal-transmission-id", "paypal-transmission-time", "paypal-transmission-sig", "paypal-cert-url", "paypal-auth-algo"];
    if (required.some((name) => !headers.get(name))) return false;
    const token = await this.token();
    const result = await this.request(this.base + "/v1/notifications/verify-webhook-signature", {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ transmission_id: headers.get(required[0]), transmission_time: headers.get(required[1]), transmission_sig: headers.get(required[2]), cert_url: headers.get(required[3]), auth_algo: headers.get(required[4]), webhook_id: this.webhookId, webhook_event: event }),
    });
    return result.verification_status === "SUCCESS";
  }
}
