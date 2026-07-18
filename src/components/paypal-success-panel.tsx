"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PAYPAL_PRODUCT } from "@/lib/paypal-product";

type ShippingAddress = {
  name?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  admin_area_2?: string | null;
  admin_area_1?: string | null;
  postal_code?: string | null;
  country_code?: string | null;
};

type CaptureResult = {
  internalOrderId?: string;
  paypalOrderId?: string;
  captureId?: string | null;
  paymentStatus?: string;
  productName?: string;
  quantity?: number | null;
  itemSubtotal?: string;
  shippingAmount?: string;
  totalAmount?: string;
  currency?: string;
  buyerName?: string | null;
  buyerEmail?: string | null;
  shippingAddress?: ShippingAddress | null;
  alreadyProcessed?: boolean;
  error?: string;
};

type PayPalSuccessPanelProps = {
  orderId: string;
  fallbackQuantity: number;
  paypalEnvironment: "sandbox" | "live";
};

function formatStatus(status?: string) {
  switch (status) {
    case "COMPLETED":
      return "已完成";
    case "CREATED":
      return "待支付";
    case "DENIED":
      return "已拒绝";
    case "CAPTURE_FAILED":
      return "捕获失败";
    case "CAPTURE_MISMATCH":
      return "金额不一致";
    case "UNKNOWN":
      return "未知";
    default:
      return status || "未知";
  }
}

function formatShippingAddress(address?: ShippingAddress | null) {
  if (!address) {
    return "Unavailable";
  }

  return [
    address.name,
    address.address_line_1,
    address.address_line_2,
    [address.admin_area_2, address.admin_area_1].filter(Boolean).join(", "),
    [address.postal_code, address.country_code].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join("\n");
}

export function PayPalSuccessPanel({
  orderId,
  fallbackQuantity,
  paypalEnvironment,
}: PayPalSuccessPanelProps) {
  const [result, setResult] = useState<CaptureResult | null>(() =>
    orderId ? null : { error: "Missing PayPal order token." }
  );
  const [loading, setLoading] = useState(Boolean(orderId));
  const isSandbox = paypalEnvironment === "sandbox";

  useEffect(() => {
    if (!orderId) {
      return;
    }

    let active = true;

    async function capture() {
      try {
        const response = await fetch("/api/paypal/capture-order", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ orderId }),
        });

        const data = (await response.json()) as CaptureResult;

        if (!response.ok) {
          throw new Error(
            data?.error ||
              (data?.paymentStatus
                ? `Payment ended with status ${data.paymentStatus}.`
                : "Unable to capture PayPal order.")
          );
        }

        if (active) {
          setResult({
            ...data,
            quantity:
              data.quantity ??
              (Number.isInteger(fallbackQuantity) && fallbackQuantity > 0
                ? fallbackQuantity
                : 1),
          });
        }
      } catch (error) {
        if (active) {
          setResult({
            error:
              error instanceof Error
                ? error.message
                : "Unable to capture PayPal order.",
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void capture();

    return () => {
      active = false;
    };
  }, [fallbackQuantity, orderId]);

  const completed = result?.paymentStatus === "COMPLETED";

  return (
    <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6">
      <h1 className="text-3xl font-semibold sm:text-4xl">Payment Success</h1>
      {isSandbox ? (
        <p className="mt-3 text-sm leading-6 text-stone-600">
          This is a sandbox test payment. No real money was charged.
        </p>
      ) : null}

      {loading ? (
        <p className="mt-6 text-sm text-stone-600">Confirming payment...</p>
      ) : null}

      {result?.error ? (
        <div className="mt-6 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.error}
        </div>
      ) : null}

      {!loading && completed ? (
        <dl className="mt-6 grid gap-4 text-sm">
          {result?.alreadyProcessed ? (
            <div className="rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
              This order was already processed. Showing saved order details.
            </div>
          ) : null}

          <div className="grid gap-1">
            <dt className="font-semibold">订单号</dt>
            <dd className="text-stone-700">{result?.internalOrderId}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">付款状态</dt>
            <dd className="text-stone-700">{formatStatus(result?.paymentStatus)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">商品</dt>
            <dd className="text-stone-700">
              {result?.productName ?? PAYPAL_PRODUCT.name}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">数量</dt>
            <dd className="text-stone-700">{result?.quantity ?? fallbackQuantity}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">商品小计</dt>
            <dd className="text-stone-700">
              {result?.currency && result?.itemSubtotal
                ? `${result.currency} ${result.itemSubtotal}`
                : "Unavailable"}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">运费</dt>
            <dd className="text-stone-700">
              {result?.currency && result?.shippingAmount
                ? `${result.currency} ${result.shippingAmount}`
                : "Unavailable"}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-semibold">订单总额</dt>
            <dd className="text-stone-700">
              {result?.currency && result?.totalAmount
                ? `${result.currency} ${result.totalAmount}`
                : "Unavailable"}
            </dd>
          </div>

          <details className="rounded-[8px] border border-stone-200 bg-white px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-semibold text-stone-900">
              Payment details
            </summary>
            <div className="mt-4 grid gap-3 text-sm text-stone-700">
              <div className="grid gap-1">
                <span className="font-semibold">PayPal Order ID</span>
                <span>{result?.paypalOrderId}</span>
              </div>
              <div className="grid gap-1">
                <span className="font-semibold">Capture ID</span>
                <span>{result?.captureId ?? "Unavailable"}</span>
              </div>
              <div className="grid gap-1">
                <span className="font-semibold">Buyer Name</span>
                <span>{result?.buyerName ?? "Unavailable"}</span>
              </div>
              <div className="grid gap-1">
                <span className="font-semibold">Buyer Email</span>
                <span>{result?.buyerEmail ?? "Unavailable"}</span>
              </div>
              <div className="grid gap-1">
                <span className="font-semibold">Shipping Address</span>
                <pre className="whitespace-pre-wrap font-sans">
                  {formatShippingAddress(result?.shippingAddress)}
                </pre>
              </div>
            </div>
          </details>
        </dl>
      ) : null}

      {!loading && !result?.error && !completed ? (
        <div className="mt-6 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Payment did not complete successfully.
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/order"
          className="rounded-[8px] bg-stone-950 px-5 py-3 text-sm font-semibold text-white"
        >
          Back to order
        </Link>
        <Link
          href="/"
          className="rounded-[8px] border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-950"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
