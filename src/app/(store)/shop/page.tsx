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

type ShopPageProps = { searchParams: Promise<{ view?: string }> };

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { view } = await searchParams;
  const products = getActiveProducts().filter((product) => view === "new" ? product.isNew : view === "best" ? Boolean(product.isBestPick) : true);
  const title = view === "new" ? "NEW ARRIVALS" : view === "best" ? "BEST PICKS" : "ALL PRODUCTS";

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl space-y-3">
          <p className="eyebrow">KRYTREEE ISLE SHOP</p>
          <h1 className="text-3xl font-medium sm:text-4xl">{title}</h1>
        </div>

        <nav className="mt-8 flex flex-wrap gap-2" aria-label="Shop categories">
          {productCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/shop/${category.slug}`}
              className="category-link"
            >
              {category.name}
            </Link>
          ))}
        </nav>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {products.length === 0 ? <p className="empty-note">No featured pieces are currently selected.</p> : null}
      </section>

      <SiteFooter />
    </main>
  );
}
