import { NextResponse } from "next/server";
import { paymentRuntime } from "@/lib/payment-runtime";
import { jsonBody, ownerHash, paymentFailure } from "@/lib/payment-http";
import { PaymentError } from "@/lib/payment-domain";
export async function POST(request: Request) {
  try {
    const body = await jsonBody(request);
    if (typeof body.orderId !== "string" || !/^[A-Za-z0-9-]{5,64}$/.test(body.orderId)) throw new PaymentError("INVALID_ORDER_ID", 400);
    const { engine, gateway } = paymentRuntime();
    return NextResponse.json({ ...await engine.reconcile(body.orderId, ownerHash(request)), environment: gateway.environment }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return paymentFailure(error); }
}
