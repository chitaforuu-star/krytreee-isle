import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OrderForm } from "@/components/order-form";
import { SiteFooter } from "@/components/site-footer";
import {
  getActiveProducts,
  getProductBySlug,
  type Product,
} from "@/data/products";
import { siteDescription, siteName } from "@/data/site";
import { getPaypalEnv } from "@/lib/paypal-server";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getActiveProducts().map((product) => ({ slug: product.slug }));
}

export function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return params.then(({ slug }) => {
    const product = getProductBySlug(slug);

    return {
      title: product?.name ?? siteName,
      description: product?.shortDescription ?? siteDescription,
      openGraph: {
        title: product?.name ?? siteName,
        description: product?.shortDescription ?? siteDescription,
        siteName,
        type: "website",
      },
    };
  });
}

function ProductBadges({ product }: { product: Product }) {
  const labels = [
    product.isNew ? "NEW" : null,
    product.isLimited ? "LIMITED" : null,
    product.madeToOrder ? "MADE TO ORDER" : null,
    product.status === "sold-out" ? "SOLD OUT" : null,
  ].filter(Boolean);

  return labels.length > 0 ? (
    <div className="mt-4 flex flex-wrap gap-2">
      {labels.map((label) => (
        <span
          key={label}
          className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium tracking-[0.12em] text-stone-700"
        >
          {label}
        </span>
      ))}
    </div>
  ) : null;
}

function ProductGallery({ product }: { product: Product }) {
  const images = product.images.length > 0 ? product.images : product.coverImage ? [product.coverImage] : [];

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-end rounded-[8px] bg-[#e9e4d9] p-6">
        <p className="max-w-sm font-serif text-4xl leading-tight text-stone-700 sm:text-5xl">
          {product.shortName ?? product.name}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {images.map((image, index) => (
        <div
          key={image}
          className="relative aspect-square overflow-hidden rounded-[8px] bg-[#f6f4ee]"
        >
          <Image
            src={image}
            alt={`${product.name} ${index + 1}`}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 55vw, 100vw"
            priority={index === 0}
          />
        </div>
      ))}
    </div>
  );
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product || !product.active || product.status === "hidden") {
    notFound();
  }

  const paypalEnvironment = getPaypalEnv() === "live" ? "live" : "sandbox";

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6">
          <Link
            href={`/shop/${product.categorySlug}`}
            className="text-sm font-semibold text-stone-600 underline underline-offset-4"
          >
            {product.category}
          </Link>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <ProductGallery product={product} />

          <div className="space-y-6">
            <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6">
              <h1 className="text-3xl font-semibold sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-4 text-xl font-semibold">
                {product.currency} {product.price.toFixed(2)}
              </p>
              <ProductBadges product={product} />
              <p className="mt-6 text-base leading-7 text-stone-600">
                {product.shortDescription}
              </p>
              <p className="mt-4 text-sm leading-6 text-stone-600">
                {product.description}
              </p>
              <dl className="mt-6 divide-y divide-stone-200 border-y border-stone-200 text-sm">
                {product.materials ? (
                  <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                    <dt className="font-semibold">Materials</dt>
                    <dd className="text-stone-600">{product.materials}</dd>
                  </div>
                ) : null}
                {product.size ? (
                  <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                    <dt className="font-semibold">Size</dt>
                    <dd className="text-stone-600">{product.size}</dd>
                  </div>
                ) : null}
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="font-semibold">Status</dt>
                  <dd className="text-stone-600">{product.status}</dd>
                </div>
              </dl>
            </div>
            <OrderForm product={product} paypalEnvironment={paypalEnvironment} />
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
