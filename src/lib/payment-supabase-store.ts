import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentOrder, PaymentPatch, PaymentEvent, PaymentFact } from "./payment-domain";
import { PaymentError, normalizeOrder } from "./payment-domain";
import type { EventClaim, PaymentStore } from "./payment-store";

export class SupabasePaymentStore implements PaymentStore {
  constructor(private client: SupabaseClient) {}
  private async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.client.rpc(name, args);
    if (error) throw new PaymentError(/LEASE_LOST/.test(error.message) ? "LEASE_LOST" : "PAYMENT_STORAGE_UNAVAILABLE", 503);
    return data as T;
  }
  async get(field: "internal_order_id" | "paypal_order_id" | "checkout_request_id", value: string) {
    const { data, error } = await this.client.from("orders").select("*").eq(field, value).maybeSingle();
    if (error) throw new PaymentError("PAYMENT_STORAGE_UNAVAILABLE", 503);
    return data ? normalizeOrder(data as PaymentOrder) : null;
  }
  async reserve(order: PaymentOrder) { return normalizeOrder(await this.rpc<PaymentOrder>("payment_reserve", { p_order: order })); }
  async claim(id: string, kind: "create" | "capture" | "reconcile", token: string) { const result = await this.rpc<{ order: PaymentOrder; recovered: boolean } | null>("payment_claim", { p_id: id, p_kind: kind, p_token: token }); return result ? { ...result, order: normalizeOrder(result.order) } : null; }
  async apply(id: string, token: string, patch: PaymentPatch, _now: string, event?: { id: string; token: string }, release = true) {
    return normalizeOrder(await this.rpc<PaymentOrder>("payment_apply", { p_id: id, p_token: token, p_patch: patch, p_event_id: event?.id ?? null, p_event_token: event?.token ?? null, p_release: release }));
  }
  async fact(fact: PaymentFact) {
    // Ignore duplicate observations without mutating the first captured fact.
    const { error } = await this.client.from("payment_facts").insert(fact);
    if (error && error.code !== "23505") throw new PaymentError("PAYMENT_FACT_STORAGE_UNAVAILABLE", 503);
  }
  event(event: PaymentEvent, token: string) { return this.rpc<EventClaim | null>("payment_receive_event", { p_event: event, p_token: token }); }
  eventResult(id: string, token: string, status: string, error: string | null) { return this.rpc<void>("payment_event_result", { p_id: id, p_token: token, p_status: status, p_error: error }); }
  async getEvent(id: string) {
    const { data, error } = await this.client.from("paypal_webhook_events").select("*").eq("paypal_event_id", id).maybeSingle();
    if (error) throw new PaymentError("PAYMENT_STORAGE_UNAVAILABLE", 503);
    return data as PaymentEvent | null;
  }
}
