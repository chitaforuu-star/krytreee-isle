import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";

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

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="overflow-hidden rounded-[8px] border border-stone-200 bg-white">
      {product.images[0] ? (
        <div className="relative aspect-square overflow-hidden bg-[#f6f4ee]">
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        </div>
      ) : (
        <Placeholder label={product.imageLabel} />
      )}
      <div className="space-y-4 p-4">
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">{product.name}</h3>
          <p className="text-sm leading-6 text-stone-600">
            {product.description}
          </p>
          <p className="text-sm font-semibold text-stone-950">
            From {product.currency} {product.priceFrom}
          </p>
          <p className="inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-stone-700">
            {product.status}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center justify-center rounded-xl border border-stone-300 px-6 py-3 text-sm font-medium text-stone-900"
          >
            View details
          </Link>
          <Link
            href={`/order?product=${product.slug}`}
            className="inline-flex items-center justify-center rounded-xl bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Buy Now
          </Link>
        </div>
      </div>
    </article>
  );
}
