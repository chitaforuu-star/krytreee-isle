import { randomUUID } from "crypto";

import { NextResponse } from "next/server";

import { buildPendingOrderRecord } from "@/lib/paypal-fulfillment";
import { createPaypalOrder, parseQuantity } from "@/lib/paypal-server";
import {
  getOrderByPayPalOrderId,
  upsertOrderRecord,
} from "@/lib/paypal-order-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { quantity?: unknown }
      | null;
    const quantity = parseQuantity(body?.quantity);

    if (!quantity) {
      return NextResponse.json(
        { error: "Quantity must be an integer between 1 and 4." },
        { status: 400 }
      );
    }

    const developmentOrigin =
      process.env.NODE_ENV === "production"
        ? undefined
        : new URL(request.url).origin;
    const internalOrderId = randomUUID();
    const order = await createPaypalOrder({
      quantity,
      internalOrderId,
      developmentOrigin,
    });
    const existing = await getOrderByPayPalOrderId(order.id);

    if (!existing) {
      await upsertOrderRecord(
        buildPendingOrderRecord({
          internalOrderId,
          paypalOrderId: order.id,
          quantity,
          createdAt: new Date().toISOString(),
        })
      );
    }

    return NextResponse.json({
      approvalUrl: order.approvalUrl,
      paypalOrderId: order.id,
      internalOrderId,
      amounts: order.amounts,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create PayPal order.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
