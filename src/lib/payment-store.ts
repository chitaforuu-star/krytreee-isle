import type { PaymentOrder, PaymentPatch, PaymentFact, PaymentEvent } from "./payment-domain";

export type EventClaim = PaymentEvent & { event_token?: string | null; event_lease_until?: string | null };
export interface PaymentStore {
  get(field: "internal_order_id" | "paypal_order_id" | "checkout_request_id", value: string): Promise<PaymentOrder | null>;
  reserve(order: PaymentOrder): Promise<PaymentOrder>;
  claim(id: string, kind: "create" | "capture" | "reconcile", token: string, now: string): Promise<{ order: PaymentOrder; recovered: boolean } | null>;
  apply(id: string, token: string, patch: PaymentPatch, now: string, event?: { id: string; token: string }, release?: boolean): Promise<PaymentOrder>;
  fact(fact: PaymentFact): Promise<void>;
  event(event: PaymentEvent, token: string, now: string): Promise<EventClaim | null>;
  eventResult(id: string, token: string, status: string, error: string | null, now: string): Promise<void>;
  getEvent(id: string): Promise<PaymentEvent | null>;
}
