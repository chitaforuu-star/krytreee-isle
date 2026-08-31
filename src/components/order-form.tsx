"use client";

import { useState } from "react";

import { isProductPurchasable, type Product } from "@/data/products";
import { calculateCheckoutAmounts } from "@/lib/paypal-pricing";

type OrderFormProps = {
  product: Product;
  paypalEnvironment: "sandbox" | "live";
};

export function OrderForm({ product, paypalEnvironment }: OrderFormProps) {
  const [quantity, setQuantity] = useState("1");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const currentQuantity = Number(quantity);
  const safeQuantity =
    Number.isInteger(currentQuantity) && currentQuantity >= 1 && currentQuantity <= 4
      ? currentQuantity
      : 1;
  const checkoutProduct = isProductPurchasable(product) ? product : null;
  const amounts = checkoutProduct
    ? calculateCheckoutAmounts(checkoutProduct, safeQuantity)
    : null;
  const canPurchase = checkoutProduct !== null;
  const isSandbox = paypalEnvironment === "sandbox";

  async function handleCheckout() {
    if (isLoading || !canPurchase) {
      return;
    }

    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/paypal/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId: product.id, quantity: safeQuantity }),
      });

      const data = (await response.json()) as
        | { approvalUrl?: string; error?: string; paymentStatus?: string }
        | undefined;

      if (!response.ok || !data?.approvalUrl) {
        throw new Error(
          data?.error ||
            (data?.paymentStatus
              ? "Duplicate payment submission was prevented."
              : "Unable to start PayPal checkout.")
        );
      }

      window.location.assign(data.approvalUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to start PayPal checkout."
      );
      setIsLoading(false);
    }
  }

  return (
    <form
      className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void handleCheckout();
      }}
    >
      <div className="grid gap-5">
        <div className="space-y-2">
          <p className="text-sm font-semibold">{product.name}</p>
          <p className="text-xs leading-5 text-stone-500">
            {isSandbox
              ? "This is a sandbox test payment. No real money was charged."
              : "Checkout is handled through PayPal with server-side amount verification."}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            Unit price
            <input
              value={`${product.currency} ${product.price.toFixed(2)}`}
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Shipping
            <input
              value={
                amounts
                  ? `${amounts.currency} ${amounts.shippingAmount}`
                  : "Configured at a later release"
              }
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-semibold">
            Quantity
            <input
              type="number"
              min="1"
              max="4"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={!canPurchase}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Item subtotal
            <input
              value={
                amounts
                  ? `${amounts.currency} ${amounts.itemSubtotal}`
                  : "Unavailable"
              }
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Order total
            <input
              value={
                amounts
                  ? `${amounts.currency} ${amounts.totalAmount}`
                  : "Unavailable"
              }
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
        </div>

        {errorMessage ? (
          <p className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isLoading || !canPurchase}
          className="inline-flex items-center justify-center rounded-[8px] bg-stone-950 px-6 py-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          {!canPurchase
            ? product.status === "sold-out"
              ? "SOLD OUT"
              : "CHECKOUT UNAVAILABLE"
            : isLoading
              ? "Redirecting to PayPal..."
              : "Checkout with PayPal"}
        </button>
      </div>
    </form>
  );
}
