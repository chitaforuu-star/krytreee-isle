"use client";
import { useEffect, useState } from "react";
import { isVariantPurchasable, type Product, type ProductVariant } from "@/data/products";
import { amounts, cents } from "@/lib/payment-money";
import { SHIPPING_ZONES } from "@/lib/shipping-zones";
import { PRODUCTION_NOTICE, PRODUCTION_NOTICE_TITLE } from "@/data/production";
type OrderFormProps = { product: Product; paypalEnvironment: "sandbox" | "live"; selectedVariant?: ProductVariant; selectionRequired?: boolean };
export function OrderForm({ product, selectedVariant, selectionRequired = false }: OrderFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [shippingCountry, setShippingCountry] = useState("US");
  const [available, setAvailable] = useState(false);
  const [environment, setEnvironment] = useState("sandbox");
  const [isLoading, setIsLoading] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");
  const eligible = isVariantPurchasable(product, selectedVariant);
  const price = selectedVariant?.price ?? product.price;
  const totals = price !== null && selectedVariant ? (() => { try { return amounts(cents(price), quantity, shippingCountry); } catch { return null; } })() : null;
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/paypal/session", { method: "POST", signal: controller.signal }).then((r) => r.json()).then((data) => {
      setAvailable(data.available === true); setEnvironment(data.environment ?? "sandbox");
    }).catch(() => undefined);
    return () => controller.abort();
  }, []);
  async function checkout() {
    if (!eligible || !available || isLoading || uncertain || !selectedVariant) return;
    setIsLoading(true); setError("");
    try {
      const key = `krytreee-checkout:${product.id}:${selectedVariant.id}:${quantity}`;
      let id = sessionStorage.getItem(key);
      if (!id) { id = crypto.randomUUID(); sessionStorage.setItem(key, id); }
      const response = await fetch("/api/paypal/create-order", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, variantId: selectedVariant.id, quantity, shippingCountryCode: shippingCountry, checkoutRequestId: id }),
      });
      const result = await response.json();
      if (!response.ok || !result.approvalUrl) {
        setUncertain(result.doNotRepay === true || result.reviewRequired === true);
        throw new Error(result.doNotRepay || result.reviewRequired ? "Your payment request needs confirmation. Please do not start another payment. Contact us for help." : "Unable to start checkout. Please check your selection or contact us.");
      }
      const url = new URL(result.approvalUrl);
      if (url.protocol !== "https:" || !["www.paypal.com", "www.sandbox.paypal.com"].includes(url.hostname)) throw new Error("Unable to open PayPal checkout.");
      window.location.assign(url.href);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to confirm this request. Please do not pay again; contact us for help.");
      if (!(failure instanceof Error) || failure instanceof TypeError) setUncertain(true);
      setIsLoading(false);
    }
  }
  const label = selectionRequired && !selectedVariant ? "SELECT A VARIANT" : !eligible ? "OPTION UNAVAILABLE" : !available ? "ORDERING OPENS SOON" : isLoading ? "Opening PayPal…" : "Buy with PayPal";
  return <form className="purchase-panel" onSubmit={(event) => { event.preventDefault(); void checkout(); }}>
    <div className="purchase-panel-heading"><p>Purchase</p><span>{available ? environment === "sandbox" ? "Sandbox checkout" : "Secure PayPal checkout" : "Order preview"}</span></div>
    <div className="quantity-row"><span>Quantity</span><div className="quantity-control">
      <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((v) => Math.max(1, v - 1))} disabled={quantity <= 1 || isLoading || uncertain}>−</button>
      <output aria-live="polite">{quantity}</output>
      <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((v) => Math.min(4, v + 1))} disabled={quantity >= 4 || isLoading || uncertain}>+</button>
    </div></div>
    <p className="shipping-destination-note">Zone A shipping is USD 8.99 for the first item and USD 2.99 for each additional item. Japan and South Korea have Free Shipping. The server confirms your destination and final amount before payment.</p>
    <label className="inquiry-field">Shipping country<select value={shippingCountry} onChange={(event) => setShippingCountry(event.target.value)} disabled={isLoading || uncertain}>{SHIPPING_ZONES.flatMap((zone) => zone.countries).map((country) => <option key={country} value={country}>{country}</option>)}</select></label>
    <p className="production-notice"><strong>{PRODUCTION_NOTICE_TITLE}</strong> {PRODUCTION_NOTICE}</p>
    <dl className="purchase-totals" aria-live="polite">
      <div><dt>Item price</dt><dd>{price === null ? "To be confirmed" : `USD ${price.toFixed(2)}`}</dd></div>
      {totals ? <><div><dt>Items ({quantity})</dt><dd>USD {totals.itemSubtotal}</dd></div><div><dt>Shipping</dt><dd>{totals.shippingAmount === "0.00" ? "Free Shipping" : `USD ${totals.shippingAmount}`}</dd></div><div className="purchase-total"><dt>Total</dt><dd>USD {totals.totalAmount}</dd></div></> : <div><dt>Shipping</dt><dd>Unavailable for this destination</dd></div>}
    </dl>
    {error ? <p className="purchase-error" role="alert">{error}</p> : null}
    <button type="submit" className="purchase-button" disabled={!eligible || !available || isLoading || uncertain}>{label}</button>
  </form>;
}
