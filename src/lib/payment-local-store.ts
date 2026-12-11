import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PaymentError, PAYMENT_PATCH_FIELDS, type PaymentOrder, type PaymentPatch, type PaymentEvent, type PaymentFact } from "./payment-domain";
import type { EventClaim, PaymentStore } from "./payment-store";

type State = { orders: PaymentOrder[]; facts: PaymentFact[]; events: EventClaim[] };
const aliases: Record<string, string> = { internalOrderId: "internal_order_id", paypalOrderId: "paypal_order_id", captureId: "capture_id", paymentStatus: "payment_status", productName: "product_name", itemSubtotal: "item_subtotal", shippingAmount: "shipping_amount", totalAmount: "total_amount", paypalCaptureAmount: "paypal_capture_amount", paypalCaptureCurrency: "paypal_capture_currency", buyerName: "buyer_name", buyerEmail: "buyer_email", shippingAddress: "shipping_address_json", createdAt: "created_at", updatedAt: "updated_at" };
export class LocalPaymentStore implements PaymentStore {
  constructor(private file: string) {}
  private async transaction<T>(operation: (state: State) => T): Promise<T> {
    await mkdir(path.dirname(this.file), { recursive: true });
    const lock = this.file + ".lock";
    const deadline = Date.now() + 5000;
    let handle;
    while (!handle) {
      try { handle = await open(lock, "wx"); await handle.writeFile(String(process.pid)); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        const pid = Number(await readFile(lock, "utf8").catch(() => "0"));
        if (pid > 0) { try { process.kill(pid, 0); } catch (failure) { if ((failure as NodeJS.ErrnoException).code === "ESRCH") { await rm(lock, { force: true }); continue; } } }
        if (Date.now() > deadline) throw new PaymentError("LOCAL_STORE_BUSY", 503);
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
    }
    try {
      let raw: Record<string, unknown> = {};
      try { raw = JSON.parse(await readFile(this.file, "utf8")); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new PaymentError("LOCAL_STORE_CORRUPT", 503); }
      const orders = (raw.orders ?? []) as Record<string, unknown>[];
      const legacyEvents = ((raw.webhookEvents ?? []) as Record<string, unknown>[]).map((e) => ({
        paypal_event_id: e.paypalEventId, event_type: e.eventType, resource_id: e.resourceId,
        processing_status: "processed", received_at: e.processedAt, processed_at: e.processedAt,
      })) as EventClaim[];
      const processedIds = (raw.processedWebhookEventIds ?? []) as string[];
      for (const id of processedIds) if (!legacyEvents.some((e) => e.paypal_event_id === id)) legacyEvents.push({ paypal_event_id: id, processing_status: "processed" } as EventClaim);
      const state: State = { orders: orders.map((order) => Object.fromEntries(Object.entries(order).map(([key, value]) => [aliases[key] ?? key, value])) as PaymentOrder), facts: (raw.facts ?? []) as PaymentFact[], events: (raw.events ?? legacyEvents) as EventClaim[] };
      const result = operation(state);
      const temporary = this.file + "." + randomUUID() + ".tmp";
      const output = await open(temporary, "wx");
      try { await output.writeFile(JSON.stringify({ ...raw, ...state, orders: state.orders.map((order) => ({ ...order, ...Object.fromEntries(Object.entries(aliases).map(([legacy, field]) => [legacy, order[field as keyof PaymentOrder]])) })), processedWebhookEventIds: [...new Set([...processedIds, ...state.events.filter((event) => ["processed", "ignored"].includes(event.processing_status)).map((event) => event.paypal_event_id)])] }, null, 2)); await output.sync(); } finally { await output.close(); }
      await rename(temporary, this.file);
      return structuredClone(result);
    } finally { await handle.close(); await rm(lock, { force: true }); }
  }
  get(field: "internal_order_id" | "paypal_order_id" | "checkout_request_id", value: string) { return this.transaction((s) => s.orders.find((o) => o[field] === value) ?? null); }
  reserve(order: PaymentOrder) { return this.transaction((s) => { const existing = s.orders.find((o) => o.checkout_request_id === order.checkout_request_id); if (existing) return existing; s.orders.push(structuredClone(order)); return order; }); }
  claim(id: string, kind: "create" | "capture" | "reconcile", token: string, now: string) {
    return this.transaction((s) => {
      const order = s.orders.find((o) => o.internal_order_id === id);
      if (!order || (order.operation_token && Date.parse(order.operation_lease_until ?? "") > Date.parse(now))) return null;
      if (kind === "create" && (order.paypal_order_id || !["CREATING", "CREATE_UNKNOWN"].includes(order.payment_status))) return null;
      if (kind !== "create" && !order.paypal_order_id) return null;
      const recovered = Boolean(order.operation_token || (kind === "create" ? order.create_started_at : order.capture_started_at));
      order.operation_token = token; order.operation_kind = kind; order.operation_lease_until = new Date(Date.parse(now) + 60000).toISOString();
      return { order, recovered };
    });
  }
  apply(id: string, token: string, patch: PaymentPatch, now: string, event?: { id: string; token: string }, release = true) {
    if (Object.keys(patch).some((key) => !PAYMENT_PATCH_FIELDS.includes(key))) return Promise.reject(new PaymentError("PATCH_FIELD_NOT_ALLOWED"));
    return this.transaction((s) => {
      const order = s.orders.find((o) => o.internal_order_id === id);
      if (!order || order.operation_token !== token || Date.parse(order.operation_lease_until ?? "") <= Date.parse(now)) throw new PaymentError("LEASE_LOST", 409);
      const eventRow = event ? s.events.find((e) => e.paypal_event_id === event.id) : null;
      if (event && (!eventRow || eventRow.event_token !== event.token || Date.parse(eventRow.event_lease_until ?? "") <= Date.parse(now))) throw new PaymentError("EVENT_LEASE_LOST");
      if (order.payment_status === "COMPLETED" && patch.payment_status && patch.payment_status !== "COMPLETED") throw new PaymentError("TERMINAL_STATE");
      if (order.paypal_order_id && patch.paypal_order_id && patch.paypal_order_id !== order.paypal_order_id) throw new PaymentError("ORDER_BINDING_MISMATCH");
      for (const field of ["capture_id", "capture_request_id", "create_started_at", "capture_started_at"] as const) {
        if (order[field] != null && patch[field] !== undefined && patch[field] !== order[field]) throw new PaymentError("PAYMENT_IDENTITY_IMMUTABLE");
      }
      if (patch.paypal_order_id && s.orders.some((o) => o.internal_order_id !== id && o.paypal_order_id === patch.paypal_order_id)) throw new PaymentError("DUPLICATE_PAYPAL_ORDER");
      if (patch.capture_id && s.orders.some((o) => o.internal_order_id !== id && o.capture_id === patch.capture_id)) throw new PaymentError("DUPLICATE_CAPTURE");
      const next = { ...order, ...patch };
      if (next.fulfillment_status === "READY" && (next.payment_status !== "COMPLETED" || !next.verification_passed || next.paypal_capture_amount !== next.total_amount || next.paypal_capture_currency !== next.currency || !next.shipping_address_json?.country_code || !next.shipping_address_json?.address_line_1 || !next.shipping_address_json?.name || !s.facts.some((f) => f.internal_order_id === id && f.paypal_order_id === next.paypal_order_id && f.capture_id === next.capture_id && f.capture_status === "COMPLETED" && f.amount === next.paypal_capture_amount && f.currency === next.currency))) throw new PaymentError("NOT_READY");
      Object.assign(order, patch, release ? { operation_token: null, operation_kind: null, operation_lease_until: null, updated_at: now } : { updated_at: now });
      if (eventRow) Object.assign(eventRow, { processing_status: "processed", processed_at: now, event_token: null, event_lease_until: null, last_error_code: null });
      return order;
    });
  }
  fact(fact: PaymentFact) { return this.transaction((s) => { if (!s.facts.some((f) => f.fact_key === fact.fact_key)) s.facts.push(structuredClone(fact)); }); }
  event(event: PaymentEvent, token: string, now: string) {
    return this.transaction((s) => {
      let row = s.events.find((e) => e.paypal_event_id === event.paypal_event_id);
      if (row && !row.environment && row.processing_status === "processed") return null;
      if (row && (row.environment !== event.environment || row.resource_id !== event.resource_id || row.capture_id !== event.capture_id || row.event_type !== event.event_type)) throw new PaymentError("EVENT_BINDING_MISMATCH");
      if (row && (["processed", "ignored"].includes(row.processing_status) || (row.event_token && Date.parse(row.event_lease_until ?? "") > Date.parse(now)))) return null;
      if (!row) { row = structuredClone(event); s.events.push(row); }
      row.event_token = token; row.event_lease_until = new Date(Date.parse(now) + 60000).toISOString(); return row;
    });
  }
  eventResult(id: string, token: string, status: string, error: string | null, now: string) { return this.transaction((s) => {
    const event = s.events.find((e) => e.paypal_event_id === id);
    if (!event || event.event_token !== token || Date.parse(event.event_lease_until ?? "") <= Date.parse(now)) throw new PaymentError("EVENT_LEASE_LOST");
    Object.assign(event, { processing_status: status, last_error_code: error, processed_at: status === "processed" || status === "ignored" ? now : null, event_token: null, event_lease_until: null });
  }); }
  getEvent(id: string) { return this.transaction((s) => s.events.find((e) => e.paypal_event_id === id) ?? null); }
}
