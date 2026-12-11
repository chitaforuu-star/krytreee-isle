import { NextResponse } from "next/server";
import { paymentRuntime } from "@/lib/payment-runtime";
import { jsonBody, ownerHash, paymentFailure, paymentOrigin, sameOrigin } from "@/lib/payment-http";
import { PaymentError } from "@/lib/payment-domain";
import { DISPLAY_ONLY_RELEASE } from "@/data/store-mode";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (DISPLAY_ONLY_RELEASE) throw new PaymentError("ORDERING_NOT_OPEN", 503);
    const body = await jsonBody(request);
    if (process.env.PAYMENT_CREATE_ENABLED !== "true") throw new PaymentError("ORDERING_NOT_OPEN", 503);
    const owner = ownerHash(request);
    if (!owner) throw new PaymentError("CHECKOUT_SESSION_REQUIRED", 403);
    const { engine } = paymentRuntime();
    return NextResponse.json(await engine.create({ productId: body.productId, variantId: body.variantId, quantity: body.quantity, checkoutRequestId: body.checkoutRequestId, shippingCountryCode: body.shippingCountryCode }, owner, paymentOrigin(request)), { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return paymentFailure(error); }
}
