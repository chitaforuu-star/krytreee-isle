import { NextResponse } from "next/server";

import { buildCompletedOrderRecord, buildPendingOrderRecord, getInternalOrderIdFromCustomId, validateCompletedCapture } from "@/lib/paypal-fulfillment";
import {
  capturePaypalOrder,
  getPaypalOrderDetails,
} from "@/lib/paypal-server";
import {
  getOrderByPayPalOrderId,
  upsertOrderRecord,
} from "@/lib/paypal-order-store";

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
    if (existing?.paymentStatus === "COMPLETED") {
      return NextResponse.json({
        ...existing,
        alreadyProcessed: true,
      });
    }

    if (existing && existing.paymentStatus !== "CREATED") {
      return NextResponse.json(
        {
          ...existing,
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
      const fallbackRecord =
        existing ??
        buildPendingOrderRecord({
          internalOrderId: "unknown",
          paypalOrderId: orderId,
          quantity: 1,
          createdAt: new Date().toISOString(),
        });

      const failedRecord = {
        ...fallbackRecord,
        paymentStatus: captureStatus === "DENIED" ? "DENIED" : "CAPTURE_FAILED",
        captureId: captureDetails?.id ?? fallbackRecord.captureId,
        paypalCaptureAmount:
          captureDetails?.amount?.value ?? fallbackRecord.paypalCaptureAmount,
        paypalCaptureCurrency:
          captureDetails?.amount?.currency_code ??
          fallbackRecord.paypalCaptureCurrency,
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
    const validation = validateCompletedCapture({
      existing,
      details: orderDetails,
    });

    if (!validation.ok) {
      const failedRecord = await upsertOrderRecord({
        ...(existing ??
          buildPendingOrderRecord({
            internalOrderId:
              getInternalOrderIdFromCustomId(
                orderDetails.purchase_units?.[0]?.custom_id
              ) ?? orderId,
            paypalOrderId: orderId,
            quantity: validation.quantity,
            createdAt: new Date().toISOString(),
          })),
        paymentStatus: "CAPTURE_MISMATCH",
        captureId: validation.captureId,
        paypalCaptureAmount: validation.paypalCaptureAmount,
        paypalCaptureCurrency: validation.paypalCaptureCurrency,
        updatedAt: new Date().toISOString(),
      });

      return NextResponse.json(
        {
          error: validation.errorMessage,
          paymentStatus: "CAPTURE_MISMATCH",
          paypalOrderId: failedRecord.paypalOrderId,
          captureId: failedRecord.captureId,
        },
        { status: 409 }
      );
    }

    const internalOrderId =
      existing?.internalOrderId ||
      getInternalOrderIdFromCustomId(orderDetails.purchase_units?.[0]?.custom_id) ||
      orderId;
    const record = buildCompletedOrderRecord({
      internalOrderId,
      details: orderDetails,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      existing,
    });

    await upsertOrderRecord(record);

    return NextResponse.json({
      ...record,
      alreadyProcessed: false,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to capture PayPal order.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
