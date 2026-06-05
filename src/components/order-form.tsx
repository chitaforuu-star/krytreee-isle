"use client";

import { useMemo, useState } from "react";
import { contact } from "@/data/contact";

type OrderFormProps = {
  productName: string;
  price: string;
};

export function OrderForm({ productName, price }: OrderFormProps) {
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");

  const whatsappUrl = useMemo(() => {
    const text = [
      "Hi Krytreee^isle,",
      "",
      "I'd like to order:",
      "",
      `Product: ${productName}`,
      `Quantity: ${quantity}`,
      "",
      `Country: ${country}`,
      `Postal Code: ${postalCode}`,
      "",
      `Message: ${message}`,
      "",
      "Thank you.",
    ].join("\n");

    return `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }, [country, message, postalCode, productName, quantity]);

  return (
    <form className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6">
      <div className="grid gap-5">
        <label className="grid gap-2 text-sm font-semibold">
          Product Name
          <input
            name="Product Name"
            defaultValue={productName}
            readOnly
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold">
          Price
          <input
            name="Price"
            defaultValue={price}
            readOnly
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            Customer Name
            <input
              name="Customer Name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Email
            <input
              name="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-semibold">
            Country
            <input
              name="Country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Postal Code
            <input
              name="Postal Code"
              value={postalCode}
              onChange={(event) => setPostalCode(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Quantity
            <input
              name="Quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
        </div>

        <label className="grid gap-2 text-sm font-semibold">
          Message
          <textarea
            name="Message"
            rows={5}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
          />
        </label>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-[8px] bg-stone-950 px-6 py-4 text-sm font-semibold text-white"
        >
          Order via WhatsApp
        </a>
      </div>
    </form>
  );
}
