import { NextResponse } from "next/server";
import { paymentRuntime } from "@/lib/payment-runtime";
import { paymentFailure, limitedBody } from "@/lib/payment-http";
import { PaymentError } from "@/lib/payment-domain";
export async function POST(request: Request) {
  try {
    const raw = await limitedBody(request, 262144);
    if (raw.length > 262144) throw new PaymentError("EVENT_TOO_LARGE", 413);
    let event;
    try { event = JSON.parse(raw); } catch { throw new PaymentError("INVALID_EVENT", 400); }
    const { engine, gateway } = paymentRuntime();
    if (!await gateway.verify(event, request.headers)) throw new PaymentError("INVALID_WEBHOOK_SIGNATURE", 401);
    const id = event?.id, type = event?.event_type;
    if (typeof id !== "string" || typeof type !== "string") throw new PaymentError("INVALID_EVENT", 400);
    const captureEvent = type.startsWith("PAYMENT.CAPTURE.");
    const orderId = captureEvent ? event.resource?.supplementary_data?.related_ids?.order_id : event.resource?.id;
    if (typeof orderId !== "string" || !orderId || (captureEvent && typeof event.resource?.id !== "string")) throw new PaymentError("EVENT_ORDER_BINDING_MISSING", 400);
    return NextResponse.json(await engine.webhook({ paypal_event_id: id, event_type: type, resource_id: orderId, capture_id: captureEvent ? event.resource.id : null, environment: gateway.environment, processing_status: "received", received_at: new Date().toISOString(), processed_at: null }));
  } catch (error) { return paymentFailure(error); }
}
