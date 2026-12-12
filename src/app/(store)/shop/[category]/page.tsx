import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/product-card";
import { SiteFooter } from "@/components/site-footer";
import {
  getProductCategory,
  getProductsByCategory,
  productCategories,
} from "@/data/products";
import { siteDescription, siteName } from "@/data/site";

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return productCategories.map((category) => ({ category: category.slug }));
}

export function generateMetadata({ params }: CategoryPageProps) {
  return params.then(({ category }) => {
    const productCategory = getProductCategory(category);

    return {
      title: productCategory ? `${productCategory.name} | ${siteName}` : siteName,
      description: siteDescription,
    };
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: categorySlug } = await params;
  const category = getProductCategory(categorySlug);

  if (!category) {
    notFound();
  }

  const products = getProductsByCategory(category.slug);

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/shop"
          className="text-sm font-semibold text-stone-600 underline underline-offset-4"
        >
          All products
        </Link>
        <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">
          {category.name}
        </h1>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        {products.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 text-sm leading-6 text-stone-600">
            New pieces for this shelf are being prepared.
          </p>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
