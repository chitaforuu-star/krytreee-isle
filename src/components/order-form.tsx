"use client";

import { useState } from "react";

import { PAYPAL_PRODUCT } from "@/lib/paypal-product";
import { calculateCheckoutAmounts } from "@/lib/paypal-pricing";

type OrderFormProps = {
  productName?: string;
  paypalEnvironment: "sandbox" | "live";
};

export function OrderForm({
  productName = PAYPAL_PRODUCT.name,
  paypalEnvironment,
}: OrderFormProps) {
  const [quantity, setQuantity] = useState("1");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const currentQuantity = Number(quantity);
  const safeQuantity =
    Number.isInteger(currentQuantity) && currentQuantity >= 1 && currentQuantity <= 4
      ? currentQuantity
      : 1;
  const amounts = calculateCheckoutAmounts(safeQuantity);
  const isSandbox = paypalEnvironment === "sandbox";

  async function handleCheckout() {
    if (isLoading) {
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
        body: JSON.stringify({ quantity: safeQuantity }),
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
          <label className="grid gap-2 text-sm font-semibold">
            Product Name
            <input
              name="Product Name"
              defaultValue={productName}
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
          <p className="text-xs leading-5 text-stone-500">
            {isSandbox
              ? "This is a sandbox test payment. No real money was charged."
              : "Checkout is handled through PayPal with server-side amount verification."}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            商品单价
            <input
              name="商品单价"
              value={`${PAYPAL_PRODUCT.currency} ${PAYPAL_PRODUCT.unitPrice.toFixed(
                2
              )}`}
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            运费
            <input
              name="运费"
              value={`${amounts.currency} ${amounts.shippingAmount}`}
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-semibold">
            Quantity
            <input
              name="Quantity"
              type="number"
              min="1"
              max="4"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            商品小计
            <input
              name="商品小计"
              value={`${amounts.currency} ${amounts.itemSubtotal}`}
              readOnly
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            订单总额
            <input
              name="订单总额"
              value={`${amounts.currency} ${amounts.totalAmount}`}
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
          disabled={isLoading}
          className="inline-flex items-center justify-center rounded-[8px] bg-stone-950 px-6 py-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "正在跳转 PayPal..." : "Checkout with PayPal"}
        </button>
      </div>
    </form>
  );
}
