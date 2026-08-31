import Image from "next/image";
import Link from "next/link";

import type { Product } from "@/data/products";

function ProductBadges({ product }: { product: Product }) {
  const labels = [
    product.isNew ? "NEW" : null,
    product.isLimited ? "LIMITED" : null,
    product.madeToOrder ? "MADE TO ORDER" : null,
    product.status === "sold-out" ? "SOLD OUT" : null,
  ].filter(Boolean);

  return labels.length > 0 ? (
    <div className="flex flex-wrap gap-2">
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

function ProductImage({ product }: { product: Product }) {
  if (product.coverImage) {
    return (
      <div className="relative aspect-square overflow-hidden bg-[#f6f4ee]">
        <Image
          src={product.coverImage}
          alt={product.name}
          fill
          className="object-cover"
          sizes="(min-width: 768px) 33vw, 100vw"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-square items-end bg-[#e9e4d9] p-5">
      <p className="max-w-[12rem] font-serif text-2xl leading-tight text-stone-700">
        {product.shortName ?? product.name}
      </p>
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="overflow-hidden rounded-[8px] border border-stone-200 bg-white">
      <Link href={`/products/${product.slug}`} className="block">
        <ProductImage product={product} />
      </Link>
      <div className="space-y-4 p-4">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
            {product.category}
          </p>
          <h3 className="text-lg font-semibold">{product.name}</h3>
          <p className="text-sm leading-6 text-stone-600">
            {product.shortDescription}
          </p>
          <p className="text-sm font-semibold text-stone-950">
            {product.currency} {product.price.toFixed(2)}
          </p>
          <ProductBadges product={product} />
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="inline-flex w-full items-center justify-center rounded-[8px] border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-950"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
