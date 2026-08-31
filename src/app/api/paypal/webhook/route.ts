import { NextResponse } from "next/server";

import {
  buildCompletedOrderRecord,
  buildPendingOrderRecord,
  getPreferredFulfillmentShippingAddress,
  getInternalOrderIdFromCustomId,
  validateCompletedCapture,
} from "@/lib/paypal-fulfillment";
import {
  DEFAULT_PRODUCT_ID,
  getProductWithShippingById,
} from "@/data/products";
import {
  getPaypalOrderDetails,
  verifyPaypalWebhookSignature,
} from "@/lib/paypal-server";
import {
  getOrderByPayPalOrderId,
  hasProcessedWebhookEvent,
  markWebhookEventProcessed,
  upsertOrderRecord,
} from "@/lib/paypal-order-store";

type PayPalWebhookEvent = {
  id?: string;
  event_type?: string;
  resource?: {
    id?: string;
    status?: string;
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
      };
    };
  };
};

function getHeader(request: Request, name: string) {
  return request.headers.get(name) ?? "";
}

function getOrderIdFromEvent(event: PayPalWebhookEvent) {
  return (
    event.resource?.supplementary_data?.related_ids?.order_id ??
    event.resource?.id ??
    ""
  );
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const event = JSON.parse(rawBody) as PayPalWebhookEvent;
    const eventId = event.id?.trim();
    const webhookId = process.env.PAYPAL_WEBHOOK_ID ?? "";

    if (!webhookId) {
      return NextResponse.json(
        { error: "PayPal webhook ID is missing." },
        { status: 500 }
      );
    }

    if (!eventId) {
      return NextResponse.json(
        { error: "Missing webhook event ID." },
        { status: 400 }
      );
    }

    const verified = await verifyPaypalWebhookSignature({
      event,
      transmissionId: getHeader(request, "paypal-transmission-id"),
      transmissionTime: getHeader(request, "paypal-transmission-time"),
      transmissionSig: getHeader(request, "paypal-transmission-sig"),
      certUrl: getHeader(request, "paypal-cert-url"),
      authAlgo: getHeader(request, "paypal-auth-algo"),
      webhookId,
    });

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid PayPal webhook signature." },
        { status: 401 }
      );
    }

    if (await hasProcessedWebhookEvent(eventId)) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    const orderId = getOrderIdFromEvent(event);

    if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
      if (event.event_type === "PAYMENT.CAPTURE.DENIED" && orderId) {
        const existing = await getOrderByPayPalOrderId(orderId);
        if (
          existing &&
          (existing.paymentStatus === "CREATED" ||
            existing.paymentStatus === "CAPTURE_FAILED")
        ) {
          await upsertOrderRecord({
            ...existing,
            paymentStatus: "DENIED",
            updatedAt: new Date().toISOString(),
          });
        }
      }

      await markWebhookEventProcessed({
        eventId,
        eventType: event.event_type ?? "UNKNOWN",
        resourceId: orderId || "unknown",
        rawPayloadJson: event,
      });

      return NextResponse.json({ received: true });
    }

    if (!orderId) {
      await markWebhookEventProcessed({
        eventId,
        eventType: event.event_type ?? "UNKNOWN",
        resourceId: "unknown",
        rawPayloadJson: event,
      });

      return NextResponse.json({ received: true, ignored: true });
    }

    const existing = await getOrderByPayPalOrderId(orderId);

    if (existing?.paymentStatus === "COMPLETED") {
      await markWebhookEventProcessed({
        eventId,
        eventType: event.event_type ?? "UNKNOWN",
        resourceId: orderId,
        rawPayloadJson: event,
      });

      return NextResponse.json({ received: true, alreadyCompleted: true });
    }

    const details = await getPaypalOrderDetails(orderId);
    const shippingAddress = getPreferredFulfillmentShippingAddress({
      primary: details,
    });
    const validation = validateCompletedCapture({
      existing,
      details,
      shippingAddress,
    });

    if (!validation.ok) {
      const failureStatus = validation.failureStatus;
      const failedRecord = await upsertOrderRecord({
        ...(existing ??
          buildPendingOrderRecord({
            internalOrderId:
              getInternalOrderIdFromCustomId(
                details.purchase_units?.[0]?.custom_id
              ) ?? orderId,
            paypalOrderId: orderId,
            product: getProductWithShippingById(DEFAULT_PRODUCT_ID)!,
            quantity: validation.quantity,
            createdAt: new Date().toISOString(),
          })),
        paymentStatus: failureStatus,
        captureId: validation.captureId,
        paypalCaptureAmount: validation.paypalCaptureAmount,
        paypalCaptureCurrency: validation.paypalCaptureCurrency,
        updatedAt: new Date().toISOString(),
      });

      await markWebhookEventProcessed({
        eventId,
        eventType: event.event_type ?? "UNKNOWN",
        resourceId: failedRecord.paypalOrderId,
        rawPayloadJson: event,
      });

      return NextResponse.json(
        {
          error: validation.errorMessage,
          paymentStatus: failureStatus,
          paypalOrderId: failedRecord.paypalOrderId,
          captureId: failedRecord.captureId,
        },
        { status: 409 }
      );
    }

    const record = buildCompletedOrderRecord({
      internalOrderId:
        existing?.internalOrderId ??
        getInternalOrderIdFromCustomId(
          details.purchase_units?.[0]?.custom_id
        ) ??
        orderId,
      details,
      product: validation.product,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      existing,
      shippingAddress,
    });

    await upsertOrderRecord(record);
    await markWebhookEventProcessed({
      eventId,
      eventType: event.event_type ?? "UNKNOWN",
      resourceId: orderId,
      rawPayloadJson: event,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to process webhook.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
