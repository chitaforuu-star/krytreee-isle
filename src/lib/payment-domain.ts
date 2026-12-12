import { cents, money, amounts } from "./payment-money";
import { shippingZoneForCountry } from "./shipping-zones";
import { createHash, randomUUID } from "node:crypto";
import { getProductById, isVariantPurchasable } from "../data/products";

export type Environment = "sandbox" | "live";
export type Address = { name?: string; address_line_1?: string; address_line_2?: string; admin_area_1?: string; admin_area_2?: string; postal_code?: string; country_code?: string };
export type PaymentOrder = {
  internal_order_id: string; paypal_order_id: string | null; capture_id: string | null;
  payment_status: string; product_name: string; quantity: number;
  item_subtotal: string; shipping_amount: string; total_amount: string; currency: string;
  paypal_capture_amount: string | null; paypal_capture_currency: string | null;
  buyer_name: string | null; buyer_email: string | null; shipping_address_json: Address | null;
  created_at: string; updated_at: string;
  snapshot_version?: number | null; catalog_version?: string | null;
  product_id?: string | null; variant_id?: string | null; sku?: string | null;
  variant_option?: string | null; variant_label?: string | null; unit_price?: string | null;
  shipping_first_item?: string | null; shipping_additional_item?: string | null;
  paypal_environment?: Environment | null; checkout_request_id?: string | null;
  checkout_owner_hash?: string | null; request_fingerprint?: string | null;
  create_request_id?: string | null; capture_request_id?: string | null;
  create_started_at?: string | null; capture_started_at?: string | null;
  approval_url?: string | null;
  operation_kind?: string | null; operation_token?: string | null; operation_lease_until?: string | null;
  fulfillment_status?: string; verification_passed?: boolean;
  last_error_code?: string | null;
  shipping_country_code?: string | null; shipping_zone_id?: string | null;
  shipping_pricing_kind?: "per-item" | "fixed-up-to-weight" | null;
  billable_weight_grams?: number | null; shipping_weight_limit_grams?: number | null;
};
export type PaymentPatch = Partial<Pick<PaymentOrder,
  "paypal_order_id" | "capture_id" | "payment_status" | "paypal_capture_amount" | "paypal_capture_currency" |
  "buyer_name" | "buyer_email" | "shipping_address_json" | "fulfillment_status" | "verification_passed" |
  "last_error_code" | "approval_url" | "create_started_at" | "capture_started_at" | "capture_request_id"
>>;
export const PAYMENT_PATCH_FIELDS = ["paypal_order_id", "capture_id", "payment_status", "paypal_capture_amount", "paypal_capture_currency", "buyer_name", "buyer_email", "shipping_address_json", "fulfillment_status", "verification_passed", "last_error_code", "approval_url", "create_started_at", "capture_started_at", "capture_request_id"];
export function normalizeOrder(order: PaymentOrder): PaymentOrder {
  const copy = { ...order };
  for (const key of ["item_subtotal", "shipping_amount", "total_amount", "unit_price", "shipping_first_item", "shipping_additional_item", "paypal_capture_amount"] as const) {
    if (copy[key] !== null && copy[key] !== undefined) copy[key] = money(cents(copy[key]!));
  }
  return copy;
}
export type PaymentFact = {
  fact_key: string; internal_order_id: string | null; paypal_order_id: string;
  capture_id: string; amount: string; currency: string; capture_status: string;
  environment: Environment; reason: string | null; observed_at: string;
};
export type PaymentEvent = { paypal_event_id: string; event_type: string; resource_id: string; capture_id: string | null; environment: Environment; processing_status: string; last_error_code?: string | null; received_at: string; processed_at: string | null };
export type ProviderDetails = {
  id: string; status?: string; intent?: string;
  payer?: { name?: { given_name?: string; surname?: string }; email_address?: string };
  links?: { rel: string; href: string }[];
  purchase_units?: {
    custom_id?: string; payee?: { merchant_id?: string };
    amount?: { currency_code?: string; value?: string; breakdown?: { item_total?: Money; shipping?: Money } };
    items?: { name?: string; sku?: string; quantity?: string; unit_amount?: Money }[];
    shipping?: { name?: { full_name?: string }; address?: Omit<Address, "name"> };
    payments?: { captures?: { id?: string; status?: string; amount?: Money; final_capture?: boolean; supplementary_data?: { related_ids?: { order_id?: string } } }[] };
  }[];
};
type Money = { value?: string; currency_code?: string };
export class PaymentError extends Error {
  constructor(public code: string, public httpStatus = 409) { super(code); }
}
export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const isUUID = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export { cents, money, amounts } from "./payment-money";
export function createSnapshot(input: { productId: string; variantId: string; quantity: number; checkoutRequestId: string; shippingCountryCode?: string }, ownerHash: string, environment: Environment, now: string, allowedCountries: string[] = ["US"]): PaymentOrder {
  if (!isUUID(input.checkoutRequestId)) throw new PaymentError("INVALID_REQUEST_ID", 400);
  if (typeof input.quantity !== "number" || !Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 4) throw new PaymentError("INVALID_QUANTITY", 400);
  const product = getProductById(input.productId);
  const variant = product?.variants?.find((item) => item.id === input.variantId);
  if (!product || !isVariantPurchasable(product, variant)) throw new PaymentError("VARIANT_UNAVAILABLE");
  const country = (input.shippingCountryCode ?? (environment === "sandbox" ? allowedCountries[0] : "")).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || !allowedCountries.includes(country)) throw new PaymentError("DESTINATION_UNSUPPORTED");
  const packagedWeight = product.packagedWeightGrams;
  if (typeof packagedWeight !== "number" || !Number.isInteger(packagedWeight) || packagedWeight < 1 || packagedWeight > 100) throw new PaymentError("WEIGHT_CONFIGURATION_INVALID", 503);
  const zone = shippingZoneForCountry(country);
  if (!zone) throw new PaymentError("DESTINATION_UNSUPPORTED");
  const totals = amounts(cents(variant.price), input.quantity, country);
  return {
    internal_order_id: randomUUID(), paypal_order_id: null, capture_id: null, payment_status: "CREATING",
    product_name: product.name, quantity: input.quantity, item_subtotal: totals.itemSubtotal,
    shipping_amount: totals.shippingAmount, total_amount: totals.totalAmount, currency: "USD",
    paypal_capture_amount: null, paypal_capture_currency: null, buyer_name: null, buyer_email: null, shipping_address_json: null,
    created_at: now, updated_at: now, snapshot_version: 2, catalog_version: "krytreee-v2-20261209",
    product_id: product.id, variant_id: variant.id, sku: variant.sku,
    variant_option: product.variantOption ?? "Default", variant_label: variant.label, unit_price: money(cents(variant.price)),
    shipping_first_item: money(zone.firstItemCents), shipping_additional_item: money(zone.additionalItemCents), paypal_environment: environment,
    shipping_country_code: country, shipping_zone_id: zone.id, shipping_pricing_kind: "fixed-up-to-weight",
    billable_weight_grams: packagedWeight * input.quantity, shipping_weight_limit_grams: packagedWeight * input.quantity,
    checkout_request_id: input.checkoutRequestId, checkout_owner_hash: ownerHash,
    request_fingerprint: fingerprint(input, environment), create_request_id: randomUUID(), capture_request_id: randomUUID(),
    create_started_at: null, capture_started_at: null, approval_url: null,
    operation_kind: null, operation_token: null, operation_lease_until: null,
    fulfillment_status: "NOT_READY", verification_passed: false, last_error_code: null,
  };
}
export const fingerprint = (input: { productId: string; variantId: string; quantity: number }, environment: Environment) => hash(JSON.stringify([environment, input.productId, input.variantId, input.quantity]));
export function itemName(order: PaymentOrder) {
  return order.variant_option === "Default" ? order.product_name : `${order.product_name} — ${order.variant_label}`;
}
export function paypalBody(order: PaymentOrder, origin: string) {
  return {
    intent: "CAPTURE",
    purchase_units: [{ custom_id: JSON.stringify({ v: 2, id: order.internal_order_id }),
      items: [{ name: itemName(order), sku: order.sku, quantity: String(order.quantity), unit_amount: { currency_code: order.currency, value: order.unit_price }, category: "PHYSICAL_GOODS" }],
      amount: { currency_code: order.currency, value: order.total_amount, breakdown: { item_total: { currency_code: order.currency, value: order.item_subtotal }, shipping: { currency_code: order.currency, value: order.shipping_amount } } },
    }],
    payment_source: { paypal: { experience_context: { brand_name: "Krytreee^isle", user_action: "PAY_NOW", shipping_preference: "GET_FROM_FILE", return_url: new URL("/order/paypal/success", origin).href, cancel_url: new URL("/order/paypal/cancel", origin).href } } },
  };
}
export function addressFrom(details: ProviderDetails): Address | null {
  const unit = details.purchase_units?.[0];
  return unit?.shipping?.address ? { ...unit.shipping.address, name: unit.shipping.name?.full_name } : null;
}
export function validateDetails(order: PaymentOrder, details: ProviderDetails, merchantId: string, allowedCountries: string[], requireAddress: boolean): string | null {
  try {
    if (details.id !== order.paypal_order_id || details.purchase_units?.length !== 1) return "ORDER_BINDING_MISMATCH";
    const unit = details.purchase_units[0];
    if (!merchantId || unit.payee?.merchant_id !== merchantId) return "PAYEE_MISMATCH";
    if (details.intent && details.intent !== "CAPTURE") return "INTENT_MISMATCH";
    if (unit.amount?.currency_code !== order.currency || cents(unit.amount?.value ?? "") !== cents(order.total_amount)) return "TOTAL_MISMATCH";
    const subtotal = unit.amount?.breakdown?.item_total, shipping = unit.amount?.breakdown?.shipping;
    if (subtotal?.currency_code !== order.currency || cents(subtotal.value ?? "") !== cents(order.item_subtotal) || shipping?.currency_code !== order.currency || cents(shipping.value ?? "") !== cents(order.shipping_amount)) return "BREAKDOWN_MISMATCH";
    if (!Number.isInteger(order.quantity) || order.quantity < 1 || order.quantity > 4 || cents(order.item_subtotal) + cents(order.shipping_amount) !== cents(order.total_amount)) return "INVALID_SAVED_AMOUNTS";
    const item = unit.items?.[0];
    if (unit.items?.length !== 1 || item?.quantity !== String(order.quantity) || item.unit_amount?.currency_code !== order.currency || cents(item.unit_amount?.value ?? "") * order.quantity !== cents(order.item_subtotal)) return "ITEM_MISMATCH";
    const custom = JSON.parse(unit.custom_id ?? "{}");
    if (order.snapshot_version === 2) {
      if (custom.v !== 2 || custom.id !== order.internal_order_id || item.sku !== order.sku || item.name !== itemName(order) || cents(item.unit_amount.value ?? "") !== cents(order.unit_price ?? "")) return "VARIANT_MISMATCH";
    } else {
      // Legacy identity comes from its saved record and the original custom_id, never today's catalog.
      if (custom.v !== undefined || custom.internalOrderId !== order.internal_order_id || item.name !== order.product_name || (custom.quantity !== undefined && custom.quantity !== order.quantity)) return "LEGACY_IDENTITY_MISMATCH";
    }
    if (requireAddress) {
      const address = addressFrom(details);
      if (!address?.name?.trim() || !address.address_line_1?.trim() || !address.admin_area_2?.trim() || !address.postal_code?.trim() || !address.country_code) return "ADDRESS_INCOMPLETE";
      if (!allowedCountries.includes(address.country_code.toUpperCase())) return "DESTINATION_UNSUPPORTED";
    }
    return null;
  } catch { return "INVALID_PROVIDER_DETAILS"; }
}
export function captureFacts(details: ProviderDetails, environment: Environment, internalId: string | null, reason: string | null, now: string): PaymentFact[] {
  return (details.purchase_units ?? []).flatMap((unit) => (unit.payments?.captures ?? []).flatMap((capture) => {
    if (!capture.id || !capture.amount?.value || !capture.amount.currency_code) return [];
    const fact = { internal_order_id: internalId, paypal_order_id: details.id, capture_id: capture.id, amount: capture.amount.value, currency: capture.amount.currency_code, capture_status: capture.status ?? "UNKNOWN", environment, reason, observed_at: now };
    return [{ ...fact, fact_key: hash(JSON.stringify([environment, details.id, capture.id, fact.amount, fact.currency, fact.capture_status, reason])) }];
  }));
}
export function publicOrder(order: PaymentOrder) {
  return { internalOrderId: order.internal_order_id, paymentStatus: order.payment_status, fulfillmentStatus: order.fulfillment_status, environment: order.paypal_environment,
    productName: order.product_name, variantId: order.variant_id, sku: order.sku, variantOption: order.variant_option, variantLabel: order.variant_label,
    quantity: order.quantity, unitPrice: order.unit_price, itemSubtotal: order.item_subtotal, shippingAmount: order.shipping_amount, totalAmount: order.total_amount, currency: order.currency,
    reviewRequired: order.payment_status === "REVIEW_REQUIRED" || order.fulfillment_status === "REVIEW_REQUIRED", doNotRepay: ["COMPLETED", "REVIEW_REQUIRED", "CAPTURE_UNKNOWN", "CAPTURING", "CREATE_UNKNOWN"].includes(order.payment_status) };
}
