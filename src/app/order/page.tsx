import type { Metadata } from "next";

import { SiteFooter } from "@/components/site-footer";
import { OrderForm } from "@/components/order-form";
import { siteDescription, siteName } from "@/data/site";
import { PAYPAL_PRODUCT } from "@/lib/paypal-product";
import { getPaypalEnv } from "@/lib/paypal-server";

export const metadata: Metadata = {
  title: siteName,
  description: siteDescription,
};

export default function OrderPage() {
  const paypalEnvironment = getPaypalEnv() === "live" ? "live" : "sandbox";
  const environmentNote =
    paypalEnvironment === "sandbox"
      ? "This is a sandbox test payment. No real money was charged."
      : "Checkout is handled through PayPal with server-side amount verification.";

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 space-y-3">
          <h1 className="text-3xl font-semibold sm:text-4xl">Order Form</h1>
          <p className="text-sm leading-6 text-stone-600">
            Checkout is handled through PayPal with server-side amount
            verification.
          </p>
          <p className="text-xs leading-5 text-stone-500">{environmentNote}</p>
        </div>
        <OrderForm
          productName={PAYPAL_PRODUCT.name}
          paypalEnvironment={paypalEnvironment}
        />
      </section>

      <SiteFooter />
    </main>
  );
}
