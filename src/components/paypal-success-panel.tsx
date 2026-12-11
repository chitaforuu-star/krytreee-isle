"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
type Result = { environment?: "sandbox" | "live"; paymentStatus?: string; fulfillmentStatus?: string; internalOrderId?: string; productName?: string; variantLabel?: string; sku?: string; quantity?: number; unitPrice?: string; itemSubtotal?: string; shippingAmount?: string; totalAmount?: string; currency?: string; reviewRequired?: boolean; doNotRepay?: boolean; error?: string };
export function PayPalSuccessPanel({ orderId }: { orderId: string; fallbackQuantity: number; paypalEnvironment: "sandbox" | "live" }) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [checks, setChecks] = useState(0);
  useEffect(() => {
    if (!orderId) return;
    let active = true;
    void fetch(checks ? "/api/paypal/reconcile" : "/api/paypal/capture-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) }).then(async (response) => {
      const data = await response.json();
      if (active) setResult(data);
    }).catch(() => { if (active) setResult({ doNotRepay: true }); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderId, checks]);
  const complete = result?.paymentStatus === "COMPLETED";
  const ready = result?.fulfillmentStatus === "READY" || result?.fulfillmentStatus === "SHIPPED";
  const rows = [["Order", result?.internalOrderId], ["Product", result?.productName], ["Variant", result?.variantLabel], ["SKU", result?.sku], ["Quantity", result?.quantity], ["Unit price", result?.unitPrice], ["Items", result?.itemSubtotal], ["Shipping", result?.shippingAmount], ["Total (USD)", result?.totalAmount]];
  return <div className="purchase-panel">
    <h1>{complete ? "Payment received" : "Payment confirmation"}</h1>
    {result?.environment === "sandbox" ? <p>Sandbox test. No real money was charged.</p> : null}
    {!orderId ? <p>No payment reference was provided.</p> : loading ? <p>Confirming your payment…</p> : complete && ready ? <p>Thank you. Your order details are confirmed.</p> : <p role="status">Your payment needs confirmation or review. Please do not pay again. Contact us with your order reference for help.</p>}
    {result?.internalOrderId ? <dl className="purchase-totals">{rows.filter(([,value]) => value !== undefined && value !== null).map(([label,value]) => <div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
    {orderId && !loading && !(complete && ready) ? <button type="button" className="purchase-button" onClick={() => { setLoading(true); setChecks((v) => v + 1); }}>Check payment status</button> : null}
    <p><Link href="/contact">Contact us</Link> · <Link href="/shop">Continue browsing</Link></p>
  </div>;
}
