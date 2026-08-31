import { randomUUID } from "crypto";

import { NextResponse } from "next/server";

import {
  getProductById,
  getProductBySlug,
  isProductPurchasable,
} from "@/data/products";
import { buildPendingOrderRecord } from "@/lib/paypal-fulfillment";
import { createPaypalOrder, parseQuantity } from "@/lib/paypal-server";
import {
  getOrderByPayPalOrderId,
  upsertOrderRecord,
} from "@/lib/paypal-order-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { productId?: unknown; productSlug?: unknown; quantity?: unknown }
      | null;
    const quantity = parseQuantity(body?.quantity);
    const productId =
      typeof body?.productId === "string" ? body.productId.trim() : "";
    const productSlug =
      typeof body?.productSlug === "string" ? body.productSlug.trim() : "";
    const productById = productId ? getProductById(productId) : undefined;
    const productBySlug = productSlug
      ? getProductBySlug(productSlug)
      : undefined;
    const product = productById ?? productBySlug;

    if (!quantity) {
      return NextResponse.json(
        { error: "Quantity must be an integer between 1 and 4." },
        { status: 400 }
      );
    }

    if (!product || (productById && productBySlug && productById.id !== productBySlug.id)) {
      return NextResponse.json(
        { error: "The requested product is not available." },
        { status: 404 }
      );
    }

    if (!isProductPurchasable(product)) {
      return NextResponse.json(
        { error: "This product is not currently available for purchase." },
        { status: 409 }
      );
    }

    const developmentOrigin =
      process.env.NODE_ENV === "production"
        ? undefined
        : new URL(request.url).origin;
    const internalOrderId = randomUUID();
    const order = await createPaypalOrder({
      product,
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
          product,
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
