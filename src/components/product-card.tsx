import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";

function ProductBadges({ product }: { product: Product }) {
  const labels = [product.isNew ? "NEW" : null, product.status === "sold-out" ? "SOLD OUT" : null, product.madeToOrder ? "MADE TO ORDER" : null].filter(Boolean);
  return labels.length ? <div className="product-badges">{labels.map((label) => <span key={label}>{label}</span>)}</div> : null;
}

export function ProductCard({ product }: { product: Product }) {
  return <Link href={`/products/${product.slug}`} className="product-card">
    <div className="product-card-image">
      {product.coverImage ? <Image src={product.coverImage} alt={product.name} fill sizes="(min-width: 1200px) 25vw, (min-width: 768px) 33vw, 50vw" className="product-image" /> : <div className="product-placeholder"><span>{product.shortName ?? product.name}</span></div>}
      <ProductBadges product={product} />
    </div>
    <div className="product-card-copy">
      <h3>{product.name}</h3>
      <p>{product.price === null ? "Price to be confirmed" : `${new Set(product.variants?.map((item) => item.price)).size > 1 ? "From " : ""}USD ${product.price.toFixed(2)}`}</p>
    </div>
  </Link>;
}
