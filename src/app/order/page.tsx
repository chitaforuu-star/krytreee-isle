import { notFound } from "next/navigation";

import { OrderForm } from "@/components/order-form";
import { SiteFooter } from "@/components/site-footer";
import {
  DEFAULT_PRODUCT_ID,
  getProductById,
  getProductBySlug,
} from "@/data/products";
import { siteDescription, siteName } from "@/data/site";
import { getPaypalEnv } from "@/lib/paypal-server";

export const metadata = {
  title: siteName,
  description: siteDescription,
};

type OrderPageProps = {
  searchParams?: Promise<{ product?: string }>;
};

export default async function OrderPage({ searchParams }: OrderPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const product = params?.product
    ? getProductBySlug(params.product)
    : getProductById(DEFAULT_PRODUCT_ID);

  if (!product || !product.active || product.status === "hidden") {
    notFound();
  }

  const paypalEnvironment = getPaypalEnv() === "live" ? "live" : "sandbox";

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
            {product.category}
          </p>
          <h1 className="text-3xl font-semibold sm:text-4xl">Order {product.name}</h1>
          <p className="text-sm leading-6 text-stone-600">
            The final PayPal amount is always calculated on the server from
            this product&apos;s catalog data.
          </p>
        </div>
        <OrderForm product={product} paypalEnvironment={paypalEnvironment} />
      </section>

      <SiteFooter />
    </main>
  );
}
