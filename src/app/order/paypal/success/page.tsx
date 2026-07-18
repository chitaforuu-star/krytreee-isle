import type { Metadata } from "next";

import { SiteFooter } from "@/components/site-footer";
import { PayPalSuccessPanel } from "@/components/paypal-success-panel";
import { siteDescription, siteName } from "@/data/site";
import { getPaypalEnv } from "@/lib/paypal-server";

export const metadata: Metadata = {
  title: siteName,
  description: siteDescription,
};

type SuccessPageProps = {
  searchParams?: Promise<{
    token?: string;
    orderId?: string;
    quantity?: string;
  }>;
};

export default async function PayPalSuccessPage({
  searchParams,
}: SuccessPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const fallbackQuantity = Number(params?.quantity ?? "1");
  const orderId = params?.token ?? params?.orderId ?? "";
  const paypalEnvironment = getPaypalEnv() === "live" ? "live" : "sandbox";

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <PayPalSuccessPanel
          orderId={orderId}
          fallbackQuantity={fallbackQuantity}
          paypalEnvironment={paypalEnvironment}
        />
      </section>

      <SiteFooter />
    </main>
  );
}
