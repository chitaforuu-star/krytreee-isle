import { NextResponse } from "next/server";

import {
  buildCompletedOrderRecord,
  getPreferredFulfillmentShippingAddress,
  validateCompletedCapture,
} from "@/lib/paypal-fulfillment";
import {
  capturePaypalOrder,
  getPaypalOrderDetails,
} from "@/lib/paypal-server";
import {
  getOrderByPayPalOrderId,
  upsertOrderRecord,
  type PaypalOrderRecord,
} from "@/lib/paypal-order-store";

function toClientOrderResponse(record: PaypalOrderRecord) {
  return {
    internalOrderId: record.internalOrderId,
    paymentStatus: record.paymentStatus,
    productName: record.productName,
    quantity: record.quantity,
    itemSubtotal: record.itemSubtotal,
    shippingAmount: record.shippingAmount,
    totalAmount: record.totalAmount,
    currency: record.currency,
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { orderId?: unknown }
      | null;
    const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";

    if (!orderId) {
      return NextResponse.json(
        { error: "Missing PayPal order ID." },
        { status: 400 }
      );
    }

    const existing = await getOrderByPayPalOrderId(orderId);
    if (!existing) {
      return NextResponse.json(
        { error: "Order was not found or is not eligible for capture." },
        { status: 404 }
      );
    }

    if (existing.paymentStatus === "COMPLETED") {
      return NextResponse.json({
        ...toClientOrderResponse(existing),
        alreadyProcessed: true,
      });
    }

    if (existing.paymentStatus !== "CREATED") {
      return NextResponse.json(
        {
          ...toClientOrderResponse(existing),
          alreadyProcessed: true,
          error: "This PayPal order has already been processed.",
        },
        { status: 409 }
      );
    }

    const capture = await capturePaypalOrder({ orderId });
    const captureStatus = capture.status ?? "UNKNOWN";
    const captureDetails = capture.purchase_units?.[0]?.payments?.captures?.[0];

    if (captureStatus !== "COMPLETED") {
      const failedRecord = {
        ...existing,
        paymentStatus: captureStatus === "DENIED" ? "DENIED" : "CAPTURE_FAILED",
        captureId: captureDetails?.id ?? existing.captureId,
        paypalCaptureAmount:
          captureDetails?.amount?.value ?? existing.paypalCaptureAmount,
        paypalCaptureCurrency:
          captureDetails?.amount?.currency_code ??
          existing.paypalCaptureCurrency,
        updatedAt: new Date().toISOString(),
      };

      await upsertOrderRecord(failedRecord);

      return NextResponse.json(
        {
          error: "PayPal capture did not complete successfully.",
          paymentStatus: captureStatus,
        },
        { status: 409 }
      );
    }

    const orderDetails = await getPaypalOrderDetails(orderId);
    const shippingAddress = getPreferredFulfillmentShippingAddress({
      primary: capture,
      fallback: orderDetails,
    });
    const validation = validateCompletedCapture({
      existing,
      details: orderDetails,
      shippingAddress,
    });

    if (!validation.ok) {
      const failureStatus = validation.failureStatus;
      const failedRecord = await upsertOrderRecord({
        ...existing,
        paymentStatus: failureStatus,
        captureId: validation.captureId,
        paypalCaptureAmount: validation.paypalCaptureAmount,
        paypalCaptureCurrency: validation.paypalCaptureCurrency,
        updatedAt: new Date().toISOString(),
      });

      return NextResponse.json(
        {
          error: validation.errorMessage,
          paymentStatus: failedRecord.paymentStatus,
        },
        { status: 409 }
      );
    }

    const record = buildCompletedOrderRecord({
      internalOrderId: existing.internalOrderId,
      details: orderDetails,
      product: validation.product,
      createdAt: existing.createdAt,
      existing,
      shippingAddress,
    });

    await upsertOrderRecord(record);

    return NextResponse.json({
      ...toClientOrderResponse(record),
      alreadyProcessed: false,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to capture PayPal order.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
