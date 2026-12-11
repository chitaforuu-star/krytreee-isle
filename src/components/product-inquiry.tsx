"use client";

import { useState } from "react";
import type { Product, ProductVariant } from "@/data/products";
import { contact } from "@/data/contact";

export function ProductInquiry({ product, variant }: { product: Product; variant?: ProductVariant }) {
  const [quantity, setQuantity] = useState(1);
  const [country, setCountry] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const option = variant ? `${product.variantOption ? `${product.variantOption}: ` : ""}${variant.label}` : "Select a variant first";
  const message = [
    "Hello Krytreee, I would like to request an order.",
    `Product: ${product.name}`,
    `Product ID: ${product.id}`,
    `SKU: ${variant?.sku ?? "Not selected"}`,
    `Option: ${option}`,
    `Displayed unit price: USD ${variant?.price?.toFixed(2) ?? product.price?.toFixed(2) ?? "Please confirm"}`,
    `Quantity: ${quantity}`,
    `Destination country/region: ${country.trim() || "Please confirm"}`,
    `Email: ${email.trim() || "Please add my email"}`,
    `Notes: ${notes.trim() || "None"}`,
    "Please confirm availability and the final shipping charge before I pay.",
  ].join("\n");
  const whatsappUrl = `${contact.whatsappUrl.split("?")[0]}?text=${encodeURIComponent(message)}`;
  const emailUrl = `mailto:${contact.emailAddress}?subject=${encodeURIComponent(`Order inquiry — ${product.name}`)}&body=${encodeURIComponent(message)}`;
  const ready = Boolean(variant && country.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

  return <section className="purchase-panel inquiry-panel" aria-labelledby="request-order-title">
    <div className="purchase-panel-heading"><h2 id="request-order-title">Request to Order</h2><span>Manual confirmation</span></div>
    <p>Send an inquiry with your item and destination. We will confirm availability and the final shipping charge before you decide whether to order.</p>
    <label className="inquiry-field">Quantity
      <select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>
        {[1, 2, 3, 4].map((number) => <option key={number} value={number}>{number}</option>)}
      </select>
    </label>
    <label className="inquiry-field">Country or region
      <input autoComplete="country-name" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Where should we ship?" required />
    </label>
    <label className="inquiry-field">Your email
      <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
    </label>
    <label className="inquiry-field">Notes <span>(optional)</span>
      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={1000} placeholder="Questions or order details" />
    </label>
    {!variant ? <p role="status">Choose a figure type, color, or size above so we can identify the correct item.</p> : null}
    <div className="inquiry-actions">
      {ready ? <a className="purchase-button" href={whatsappUrl} target="_blank" rel="noopener noreferrer">Continue in WhatsApp</a> : <button className="purchase-button" type="button" disabled>Continue in WhatsApp</button>}
      {ready ? <a className="inquiry-email-link" href={emailUrl}>Prepare email</a> : <button className="inquiry-email-link" type="button" disabled>Prepare email</button>}
    </div>
    <small>This opens your messaging app with a draft. Review it and press Send; the website does not transmit or store the inquiry. If neither contact method works, use the Contact page.</small>
  </section>;
}
