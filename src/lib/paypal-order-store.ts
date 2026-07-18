import "server-only";

import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import { getSupabaseServerClient } from "@/lib/supabase-server";

export type ShippingAddress = {
  name?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  admin_area_2?: string | null;
  admin_area_1?: string | null;
  postal_code?: string | null;
  country_code?: string | null;
};

export type PaypalOrderRecord = {
  id?: string;
  internalOrderId: string;
  paypalOrderId: string;
  captureId: string | null;
  paymentStatus: string;
  productName: string;
  quantity: number;
  itemSubtotal: string;
  shippingAmount: string;
  totalAmount: string;
  currency: string;
  paypalCaptureAmount: string | null;
  paypalCaptureCurrency: string | null;
  buyerName: string | null;
  buyerEmail: string | null;
  shippingAddress: ShippingAddress | null;
  createdAt: string;
  updatedAt: string;
};

type StoredWebhookEvent = {
  paypalEventId: string;
  eventType: string;
  resourceId: string;
  processedAt: string;
  rawPayloadJson: unknown;
};

type OrderStoreFile = {
  orders: PaypalOrderRecord[];
  webhookEvents: StoredWebhookEvent[];
  processedWebhookEventIds: string[];
};

type OrderRow = {
  id: string;
  internal_order_id: string;
  paypal_order_id: string;
  capture_id: string | null;
  payment_status: string;
  product_name: string;
  quantity: number;
  item_subtotal: string;
  shipping_amount: string;
  total_amount: string;
  currency: string;
  paypal_capture_amount: string | null;
  paypal_capture_currency: string | null;
  buyer_name: string | null;
  buyer_email: string | null;
  shipping_address_json: ShippingAddress | null;
  created_at: string;
  updated_at: string;
};

type WebhookEventRow = {
  id: string;
  paypal_event_id: string;
  event_type: string;
  resource_id: string;
  processed_at: string;
  raw_payload_json: unknown;
};

const STORE_PATH = path.join(process.cwd(), ".data", "paypal-orders.json");

function createEmptyStore(): OrderStoreFile {
  return {
    orders: [],
    webhookEvents: [],
    processedWebhookEventIds: [],
  };
}

async function readStore(): Promise<OrderStoreFile> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<OrderStoreFile>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      webhookEvents: Array.isArray(parsed.webhookEvents)
        ? parsed.webhookEvents
        : [],
      processedWebhookEventIds: Array.isArray(parsed.processedWebhookEventIds)
        ? parsed.processedWebhookEventIds
        : [],
    };
  } catch {
    return createEmptyStore();
  }
}

async function writeStore(store: OrderStoreFile) {
  await mkdir(path.dirname(STORE_PATH), { recursive: true });
  await writeFile(STORE_PATH, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

function getStoreMode() {
  const client = getSupabaseServerClient();
  if (client) {
    return { kind: "supabase" as const, client };
  }

  return { kind: "local" as const };
}

function toOrderRow(record: PaypalOrderRecord) {
  return {
    internal_order_id: record.internalOrderId,
    paypal_order_id: record.paypalOrderId,
    capture_id: record.captureId,
    payment_status: record.paymentStatus,
    product_name: record.productName,
    quantity: record.quantity,
    item_subtotal: record.itemSubtotal,
    shipping_amount: record.shippingAmount,
    total_amount: record.totalAmount,
    currency: record.currency,
    paypal_capture_amount: record.paypalCaptureAmount,
    paypal_capture_currency: record.paypalCaptureCurrency,
    buyer_name: record.buyerName,
    buyer_email: record.buyerEmail,
    shipping_address_json: record.shippingAddress,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  };
}

function fromOrderRow(row: OrderRow): PaypalOrderRecord {
  return {
    id: row.id,
    internalOrderId: row.internal_order_id,
    paypalOrderId: row.paypal_order_id,
    captureId: row.capture_id,
    paymentStatus: row.payment_status,
    productName: row.product_name,
    quantity: row.quantity,
    itemSubtotal: row.item_subtotal,
    shippingAmount: row.shipping_amount,
    totalAmount: row.total_amount,
    currency: row.currency,
    paypalCaptureAmount: row.paypal_capture_amount,
    paypalCaptureCurrency: row.paypal_capture_currency,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    shippingAddress: row.shipping_address_json,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toWebhookEventRow(input: StoredWebhookEvent) {
  return {
    paypal_event_id: input.paypalEventId,
    event_type: input.eventType,
    resource_id: input.resourceId,
    processed_at: input.processedAt,
    raw_payload_json: input.rawPayloadJson,
  };
}

function fromWebhookEventRow(row: WebhookEventRow): StoredWebhookEvent {
  return {
    paypalEventId: row.paypal_event_id,
    eventType: row.event_type,
    resourceId: row.resource_id,
    processedAt: row.processed_at,
    rawPayloadJson: row.raw_payload_json,
  };
}

function normalizeStore(store: OrderStoreFile): OrderStoreFile {
  return {
    orders: store.orders.map((record) => ({
      ...record,
      captureId: record.captureId ?? null,
      paypalCaptureAmount: record.paypalCaptureAmount ?? null,
      paypalCaptureCurrency: record.paypalCaptureCurrency ?? null,
      buyerName: record.buyerName ?? null,
      buyerEmail: record.buyerEmail ?? null,
      shippingAddress: record.shippingAddress ?? null,
    })),
    webhookEvents: store.webhookEvents.map((event) => ({
      ...event,
    })),
    processedWebhookEventIds: Array.isArray(store.processedWebhookEventIds)
      ? store.processedWebhookEventIds
      : [],
  };
}

async function readLocalStore() {
  return normalizeStore(await readStore());
}

export async function getOrderByPayPalOrderId(paypalOrderId: string) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { data, error } = await storeMode.client
      .from("orders")
      .select("*")
      .eq("paypal_order_id", paypalOrderId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? fromOrderRow(data as OrderRow) : null;
  }

  const store = await readLocalStore();
  return store.orders.find((order) => order.paypalOrderId === paypalOrderId) ?? null;
}

export async function getOrderByInternalOrderId(internalOrderId: string) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { data, error } = await storeMode.client
      .from("orders")
      .select("*")
      .eq("internal_order_id", internalOrderId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? fromOrderRow(data as OrderRow) : null;
  }

  const store = await readLocalStore();
  return store.orders.find((order) => order.internalOrderId === internalOrderId) ?? null;
}

export async function upsertOrderRecord(record: PaypalOrderRecord) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { data, error } = await storeMode.client
      .from("orders")
      .upsert(toOrderRow(record), { onConflict: "paypal_order_id" })
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? fromOrderRow(data as OrderRow) : record;
  }

  const store = await readLocalStore();
  const index = store.orders.findIndex(
    (order) => order.paypalOrderId === record.paypalOrderId
  );

  if (index >= 0) {
    store.orders[index] = record;
  } else {
    store.orders.push(record);
  }

  await writeStore(store);
  return record;
}

export async function markWebhookEventProcessed(input: {
  eventId: string;
  eventType: string;
  resourceId: string;
  rawPayloadJson: unknown;
}) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { error } = await storeMode.client
      .from("paypal_webhook_events")
      .upsert(
        toWebhookEventRow({
          paypalEventId: input.eventId,
          eventType: input.eventType,
          resourceId: input.resourceId,
          processedAt: new Date().toISOString(),
          rawPayloadJson: input.rawPayloadJson,
        }),
        { onConflict: "paypal_event_id" }
      );

    if (error) {
      throw new Error(error.message);
    }

    return;
  }

  const store = await readLocalStore();
  const eventRecord: StoredWebhookEvent = {
    paypalEventId: input.eventId,
    eventType: input.eventType,
    resourceId: input.resourceId,
    processedAt: new Date().toISOString(),
    rawPayloadJson: input.rawPayloadJson,
  };

  const existingIndex = store.webhookEvents.findIndex(
    (event) => event.paypalEventId === input.eventId
  );

  if (existingIndex >= 0) {
    store.webhookEvents[existingIndex] = eventRecord;
  } else {
    store.webhookEvents.push(eventRecord);
  }

  if (!store.processedWebhookEventIds.includes(input.eventId)) {
    store.processedWebhookEventIds.push(input.eventId);
  }

  await writeStore(store);
}

export async function getWebhookEventByEventId(eventId: string) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { data, error } = await storeMode.client
      .from("paypal_webhook_events")
      .select("*")
      .eq("paypal_event_id", eventId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? fromWebhookEventRow(data as WebhookEventRow) : null;
  }

  const store = await readLocalStore();
  return (
    store.webhookEvents.find((event) => event.paypalEventId === eventId) ?? null
  );
}

export async function hasProcessedWebhookEvent(eventId: string) {
  const storeMode = getStoreMode();

  if (storeMode.kind === "supabase") {
    const { data, error } = await storeMode.client
      .from("paypal_webhook_events")
      .select("paypal_event_id")
      .eq("paypal_event_id", eventId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return Boolean(data);
  }

  const store = await readLocalStore();
  return (
    store.processedWebhookEventIds.includes(eventId) ||
    store.webhookEvents.some((event) => event.paypalEventId === eventId)
  );
}
