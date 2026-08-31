import Link from "next/link";

import { ProductCard } from "@/components/product-card";
import { SiteFooter } from "@/components/site-footer";
import {
  getActiveProducts,
  productCategories,
} from "@/data/products";
import { siteDescription, siteName } from "@/data/site";

export const metadata = {
  title: `Shop | ${siteName}`,
  description: siteDescription,
};

export default function ShopPage() {
  const products = getActiveProducts();

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
            Krytreee^isle shop
          </p>
          <h1 className="text-4xl font-semibold sm:text-5xl">Small worlds to keep</h1>
          <p className="text-sm leading-6 text-stone-600">
            Each available piece is prepared for PayPal checkout with
            server-side price and shipping verification.
          </p>
        </div>

        <nav className="mt-8 flex flex-wrap gap-2" aria-label="Shop categories">
          {productCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/shop/${category.slug}`}
              className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
            >
              {category.name}
            </Link>
          ))}
        </nav>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
