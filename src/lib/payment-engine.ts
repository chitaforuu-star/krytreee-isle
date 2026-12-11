import { randomUUID } from "node:crypto";
import { PaymentError, createSnapshot, fingerprint, validateDetails, captureFacts, addressFrom, publicOrder, paypalBody, isUUID, cents, type PaymentOrder, type PaymentEvent, type ProviderDetails, type Environment } from "./payment-domain";
import type { PaymentStore } from "./payment-store";

export interface PaymentGateway {
  environment: Environment; merchantId: string;
  create(body: ReturnType<typeof paypalBody>, requestId: string): Promise<ProviderDetails>;
  get(id: string): Promise<ProviderDetails>;
  capture(id: string, requestId: string): Promise<ProviderDetails>;
}
// Conservative ceiling; never assume an account-specific extension of PayPal retention.
export const IDEMPOTENCY_WINDOW_MS = 6 * 60 * 60 * 1000;
const REQUEST_SAFETY_MS = 60000;
export class PaymentEngine {
  constructor(private store: PaymentStore, private gateway: PaymentGateway, private countries: string[], private now = () => new Date().toISOString()) {}
  private checkEnvironment(order: PaymentOrder) {
    if (order.snapshot_version != null && order.snapshot_version !== 2) throw new PaymentError("SNAPSHOT_VERSION_UNSUPPORTED");
    if (order.paypal_environment && order.paypal_environment !== this.gateway.environment) throw new PaymentError("ENVIRONMENT_MISMATCH");
  }
  private expired(start?: string | null) { return Boolean(start && (!Number.isFinite(Date.parse(start)) || Date.parse(this.now()) - Date.parse(start) >= IDEMPOTENCY_WINDOW_MS - REQUEST_SAFETY_MS)); }
  private ensureRequestLease(order: PaymentOrder) {
    const remaining = Date.parse(order.operation_lease_until ?? "") - Date.parse(this.now());
    if (!Number.isFinite(remaining) || remaining < 35000) throw new PaymentError("LEASE_LOST");
  }
  async create(input: { productId: string; variantId: string; quantity: number; checkoutRequestId: string; shippingCountryCode?: string }, owner: string, origin: string) {
    if (!isUUID(input.checkoutRequestId) || typeof input.productId !== "string" || typeof input.variantId !== "string" || typeof input.quantity !== "number" || !Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 4) throw new PaymentError("INVALID_CHECKOUT_REQUEST", 400);
    let order = await this.store.get("checkout_request_id", input.checkoutRequestId);
    if (!order) order = await this.store.reserve(createSnapshot(input, owner, this.gateway.environment, this.now(), this.countries));
    if (order.checkout_owner_hash !== owner || order.request_fingerprint !== fingerprint(input, this.gateway.environment)) throw new PaymentError("CHECKOUT_REQUEST_CONFLICT");
    this.checkEnvironment(order);
    if (order.paypal_order_id && order.approval_url && order.payment_status === "CREATED") return { ...publicOrder(order), approvalUrl: order.approval_url };
    if (order.payment_status === "COMPLETED" || order.payment_status === "REVIEW_REQUIRED") return publicOrder(order);
    const token = randomUUID();
    const claimed = await this.store.claim(order.internal_order_id, "create", token, this.now());
    if (!claimed) throw new PaymentError("PAYMENT_PROCESSING", 202);
    order = claimed.order;
    if (order.paypal_order_id) {
      await this.store.apply(order.internal_order_id, token, {}, this.now());
      throw new PaymentError("PAYMENT_PROCESSING", 202);
    }
    if (this.expired(order.create_started_at)) return publicOrder(await this.store.apply(order.internal_order_id, token, { payment_status: "REVIEW_REQUIRED", fulfillment_status: "REVIEW_REQUIRED", last_error_code: "CREATE_IDEMPOTENCY_EXPIRED" }, this.now()));
    try {
      order = await this.store.apply(order.internal_order_id, token, { create_started_at: order.create_started_at ?? this.now() }, this.now(), undefined, false);
      this.ensureRequestLease(order);
      // With no provider order ID, replaying this SAME request ID is the only safe create recovery.
      const created = await this.gateway.create(paypalBody(order, origin), order.create_request_id!);
      const approvalUrl = created.links?.find((link) => link.rel === "approve" || link.rel === "payer-action")?.href;
      const expectedHost = this.gateway.environment === "sandbox" ? "www.sandbox.paypal.com" : "www.paypal.com";
      if (!created.id || !approvalUrl || new URL(approvalUrl).hostname !== expectedHost || new URL(approvalUrl).protocol !== "https:") throw new PaymentError("INVALID_APPROVAL_RESPONSE");
      order = await this.store.apply(order.internal_order_id, token, { paypal_order_id: created.id, approval_url: approvalUrl, payment_status: "CREATED", last_error_code: null }, this.now());
      return { ...publicOrder(order), approvalUrl };
    } catch (error) {
      await this.store.apply(order.internal_order_id, token, { payment_status: "CREATE_UNKNOWN", last_error_code: "CREATE_RESULT_UNKNOWN" }, this.now()).catch(() => undefined);
      if (error instanceof PaymentError && error.code === "LEASE_LOST") throw error;
      throw new PaymentError("CREATE_RESULT_UNKNOWN_DO_NOT_RESTART", 503);
    }
  }
  async capture(paypalOrderId: string, owner?: string) {
    const order = await this.store.get("paypal_order_id", paypalOrderId);
    if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
    this.checkEnvironment(order);
    if (order.snapshot_version === 2 && order.checkout_owner_hash !== owner) throw new PaymentError("ORDER_NOT_FOUND", 404);
    if (order.payment_status === "COMPLETED" && order.fulfillment_status === "READY") return publicOrder(order);
    return publicOrder(await this.process(order, true));
  }
  async reconcile(paypalOrderId: string, owner?: string) {
    const order = await this.store.get("paypal_order_id", paypalOrderId);
    if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
    this.checkEnvironment(order);
    if (order.snapshot_version === 2 && order.checkout_owner_hash !== owner) throw new PaymentError("ORDER_NOT_FOUND", 404);
    if (order.payment_status === "COMPLETED" && order.fulfillment_status === "READY") return publicOrder(order);
    return publicOrder(await this.process(order, false));
  }
  private async observe(order: PaymentOrder, details: ProviderDetails, reason: string | null) {
    const facts = captureFacts(details, this.gateway.environment, order.internal_order_id, reason, this.now());
    // Facts are append-only observations, even if the request has lost its state-write lease.
    for (const fact of facts) await this.store.fact(fact);
    return facts;
  }
  private async settle(order: PaymentOrder, token: string, details: ProviderDetails, event?: { id: string; token: string; captureId?: string | null }): Promise<PaymentOrder> {
    let reason = validateDetails(order, details, this.gateway.merchantId, this.countries, true);
    const facts = captureFacts(details, this.gateway.environment, order.internal_order_id, reason, this.now());
    const completed = facts.filter((fact) => fact.capture_status === "COMPLETED");
    if (completed.length !== 1 || facts.length !== 1) reason ??= "CAPTURE_COUNT_OR_STATUS_MISMATCH";
    if (event?.captureId && !facts.some((fact) => fact.capture_id === event.captureId)) reason ??= "EVENT_CAPTURE_MISMATCH";
    const fact = completed[0];
    if (fact && (fact.currency !== order.currency || cents(fact.amount) !== cents(order.total_amount))) reason ??= "CAPTURE_AMOUNT_MISMATCH";
    const paid = completed.length > 0;
    await this.observe(order, details, reason);
    if (reason) return this.store.apply(order.internal_order_id, token, {
      payment_status: order.payment_status === "COMPLETED" ? "COMPLETED" : paid ? "REVIEW_REQUIRED" : "CAPTURE_UNKNOWN",
      fulfillment_status: "REVIEW_REQUIRED", verification_passed: false, last_error_code: reason,
      // Actual capture facts never replace the contracted price/subtotal/shipping.
      ...(facts.length === 1 ? { capture_id: facts[0].capture_id, paypal_capture_amount: facts[0].amount, paypal_capture_currency: facts[0].currency } : {}),
    }, this.now(), event);
    const address = addressFrom(details);
    return this.store.apply(order.internal_order_id, token, {
      payment_status: "COMPLETED", fulfillment_status: order.fulfillment_status === "SHIPPED" ? "SHIPPED" : "READY", verification_passed: true, last_error_code: null,
      capture_id: fact.capture_id, paypal_capture_amount: fact.amount, paypal_capture_currency: fact.currency,
      shipping_address_json: address, buyer_name: address?.name ?? null, buyer_email: details.payer?.email_address ?? null,
    }, this.now(), event);
  }
  private async process(initial: PaymentOrder, allowCapture: boolean, event?: { id: string; token: string; captureId?: string | null }): Promise<PaymentOrder> {
    const token = randomUUID();
    const claim = await this.store.claim(initial.internal_order_id, allowCapture ? "capture" : "reconcile", token, this.now());
    if (!claim) throw new PaymentError("PAYMENT_PROCESSING", 202);
    let order = claim.order;
    this.checkEnvironment(order);
    try {
      // Always reconcile after acquiring a lease, including expired-lease takeover.
      const details = await this.gateway.get(order.paypal_order_id!);
      const allCaptures = details.purchase_units?.flatMap((unit) => unit.payments?.captures ?? []) ?? [];
      if (event?.captureId && allCaptures.length && !allCaptures.some((capture) => capture.id === event.captureId)) {
        await this.observe(order, details, "EVENT_CAPTURE_MISMATCH");
        await this.store.apply(order.internal_order_id, token, {}, this.now());
        throw new PaymentError("EVENT_CAPTURE_MISMATCH");
      }
      if (allCaptures.length || details.status === "COMPLETED") return await this.settle(order, token, details, event);
      const reason = validateDetails(order, details, this.gateway.merchantId, this.countries, true);
      if (reason) return await this.store.apply(order.internal_order_id, token, { payment_status: "REVIEW_REQUIRED", fulfillment_status: "REVIEW_REQUIRED", last_error_code: reason }, this.now(), event);
      if (!allowCapture || details.status !== "APPROVED" || ["REVIEW_REQUIRED", "DENIED"].includes(order.payment_status)) {
        order = await this.store.apply(order.internal_order_id, token, {}, this.now());
        throw new PaymentError("PAYMENT_NOT_CAPTURED", 202);
      }
      if (this.expired(order.capture_started_at)) return await this.store.apply(order.internal_order_id, token, { payment_status: "REVIEW_REQUIRED", fulfillment_status: "REVIEW_REQUIRED", last_error_code: "CAPTURE_IDEMPOTENCY_EXPIRED" }, this.now());
      order = await this.store.apply(order.internal_order_id, token, { payment_status: "CAPTURING", capture_request_id: order.capture_request_id ?? randomUUID(), capture_started_at: order.capture_started_at ?? this.now() }, this.now(), undefined, false);
      this.ensureRequestLease(order);
      const captured = await this.gateway.capture(order.paypal_order_id!, order.capture_request_id!);
      await this.observe(order, captured, null);
      // Capture responses may omit items; fetch authoritative full order before READY.
      const complete = await this.gateway.get(order.paypal_order_id!);
      return await this.settle(order, token, complete, event);
    } catch (error) {
      if (error instanceof PaymentError && ["PAYMENT_NOT_CAPTURED", "LEASE_LOST", "EVENT_LEASE_LOST", "EVENT_CAPTURE_MISMATCH"].includes(error.code)) throw error;
      await this.store.apply(order.internal_order_id, token, { payment_status: order.payment_status === "COMPLETED" ? "COMPLETED" : "CAPTURE_UNKNOWN", fulfillment_status: "NOT_READY", last_error_code: "PROVIDER_OR_STORAGE_UNCERTAIN" }, this.now()).catch(() => undefined);
      throw new PaymentError("PAYMENT_RESULT_UNKNOWN_DO_NOT_PAY_AGAIN", 503);
    }
  }
  async webhook(receipt: PaymentEvent) {
    if (receipt.environment !== this.gateway.environment) throw new PaymentError("ENVIRONMENT_MISMATCH");
    const eventToken = randomUUID();
    const event = await this.store.event(receipt, eventToken, this.now());
    if (!event) {
      const stored = await this.store.getEvent(receipt.paypal_event_id);
      if (stored && ["processed", "ignored"].includes(stored.processing_status)) return { received: true, duplicate: true };
      throw new PaymentError("EVENT_PROCESSING", 503);
    }
    const order = await this.store.get("paypal_order_id", receipt.resource_id);
    if (!order) {
      // Keep independent payment observations even when the local order binding is missing.
      try {
        const details = await this.gateway.get(receipt.resource_id);
        if (details.id === receipt.resource_id && details.purchase_units?.[0]?.payee?.merchant_id === this.gateway.merchantId) {
          for (const fact of captureFacts(details, this.gateway.environment, null, "LOCAL_ORDER_NOT_FOUND", this.now())) await this.store.fact(fact);
        }
      } catch { /* Event remains retryable; no fabricated order is created. */ }
      await this.store.eventResult(receipt.paypal_event_id, eventToken, "retryable", "ORDER_NOT_FOUND", this.now());
      throw new PaymentError("ORDER_NOT_FOUND_RETRY_EVENT", 503);
    }
    try {
      this.checkEnvironment(order);
      if (receipt.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
        // Other events do not initiate payment or downgrade a completed payment.
        await this.store.eventResult(receipt.paypal_event_id, eventToken, "ignored", null, this.now());
        return { received: true };
      }
      const result = await this.process(order, false, { id: receipt.paypal_event_id, token: eventToken, captureId: receipt.capture_id });
      return { received: true, reviewRequired: result.fulfillment_status === "REVIEW_REQUIRED" };
    } catch (error) {
      await this.store.eventResult(receipt.paypal_event_id, eventToken, error instanceof PaymentError && error.code === "EVENT_CAPTURE_MISMATCH" ? "review_required" : "retryable", error instanceof PaymentError ? error.code : "TEMPORARY_FAILURE", this.now()).catch(() => undefined);
      throw new PaymentError("EVENT_RETRY_REQUIRED", 503);
    }
  }
  async recoverOrder(internalId: string, origin = "http://localhost:3001") {
    const order = await this.store.get("internal_order_id", internalId);
    if (!order) throw new PaymentError("ORDER_NOT_FOUND", 404);
    this.checkEnvironment(order);
    if (!order.paypal_order_id && order.snapshot_version === 2 && order.checkout_request_id && order.product_id && order.variant_id && order.checkout_owner_hash) {
      return this.create({ productId: order.product_id, variantId: order.variant_id, quantity: order.quantity, checkoutRequestId: order.checkout_request_id, shippingCountryCode: order.shipping_country_code ?? undefined }, order.checkout_owner_hash, origin);
    }
    return publicOrder(await this.process(order, false));
  }
  async recoverEvent(id: string) {
    const event = await this.store.getEvent(id);
    if (!event) throw new PaymentError("EVENT_NOT_FOUND", 404);
    if (["processed", "ignored"].includes(event.processing_status)) return { received: true, duplicate: true };
    return this.webhook(event);
  }
}
