import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { siteDescription, siteName } from "@/data/site";
import { getProductBySlug, products } from "@/data/products";
import Link from "next/link";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: siteName,
    description: siteDescription,
    openGraph: {
      title: siteName,
      description: siteDescription,
      siteName,
      type: "website",
    },
  };
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="flex aspect-square items-center justify-center rounded-[8px] border border-stone-200 bg-[#f6f4ee]">
      <div className="text-center">
        <div className="mx-auto mb-3 h-24 w-24 rounded-full border border-stone-300 bg-[#fbfaf6]" />
        <p className="text-sm font-semibold text-stone-700">{label}</p>
      </div>
    </div>
  );
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {product.images.length > 0 ? (
              product.images.map((image, index) => (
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
              ))
            ) : (
              <Placeholder label={product.imageLabel} />
            )}
          </div>

          <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6">
            <p className="text-sm font-medium text-stone-500">
              {product.category}
            </p>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-4 text-xl font-semibold">
              From {product.currency} {product.priceFrom}
            </p>
            <p className="mt-3 inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-stone-700">
              {product.status}
            </p>
            <p className="mt-6 text-base leading-7 text-stone-600">
              {product.description}
            </p>
            <dl className="mt-6 divide-y divide-stone-200 border-y border-stone-200 text-sm">
              <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                <dt className="font-semibold">Size</dt>
                <dd className="text-stone-600">{product.size}</dd>
              </div>
              <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                <dt className="font-semibold">Material</dt>
                <dd className="text-stone-600">{product.material}</dd>
              </div>
              <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                <dt className="font-semibold">Shipping</dt>
                <dd className="text-stone-600">{product.shippingNote}</dd>
              </div>
            </dl>
            <Link
              href={`/order?product=${product.slug}`}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Buy Now
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
