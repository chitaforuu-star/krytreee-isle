"use client";

import { useState } from "react";
import { isVariantPurchasable, type Product } from "@/data/products";
import { ProductGallery } from "@/components/product-gallery";
import { ProductVariantSelector } from "@/components/product-variant-selector";
import { OrderForm } from "@/components/order-form";
import { ProductInquiry } from "@/components/product-inquiry";
import { PRODUCTION_NOTICE, PRODUCTION_NOTICE_TITLE } from "@/data/production";

export function ProductPurchase({ product }: { product: Product }) {
  // Keep the server-rendered choice and the browser's required radio behavior in sync.
  // A required radio group may be auto-selected by the browser before hydration;
  // selecting the first trusted catalog variant explicitly avoids a blank SKU/price
  // state and ensures inquiry links always carry a concrete SKU.
  const [selectedId, setSelectedId] = useState<string | null>(product.variants?.[0]?.id ?? null);
  const variant = product.variants?.find((item) => item.id === selectedId);
  const price = variant ? variant.price : product.price;
  const showFrom = !variant && new Set(product.variants?.map((item) => item.price)).size > 1;
  // A selected variant with missing media must never fall back to another variant.
  const galleryProduct = variant ? { ...product, images: variant.images, galleryImages: variant.images, coverImage: variant.images[0] ?? null, shortName: `${variant.label} — photo pending` } : product;
  return <section className="product-detail-layout">
    <ProductGallery key={selectedId ?? product.id} product={galleryProduct} />
    <div className="product-summary">
      <div className="product-status-tags">{product.isNew ? <span>NEW</span> : null}<span>MADE TO ORDER</span>{product.isLimited ? <span>LIMITED</span> : null}</div>
      <h1>{product.name}</h1>
      <p className="product-price" aria-live="polite">{price === null ? "Price to be confirmed" : `${showFrom ? "From " : ""}${product.currency} ${price.toFixed(2)}`}</p>
      <p className="product-short-description">{product.shortDescription}</p>
      <ProductVariantSelector product={product} selectedId={selectedId} onSelect={(item) => setSelectedId(item.id)} />
      {variant ? <p className="variant-sku" aria-live="polite">{product.variantOption ? `${product.variantOption}: ${variant.label} · ` : ""}SKU: {variant.sku}</p> : null}
      {product.id === "demogorgon-hood" && variant ? <p>Fits the corresponding {variant.label.toLowerCase()} standing baby figure (Baby Size, approximately 4–5 cm).</p> : null}
      <p className="product-production-time"><strong>{PRODUCTION_NOTICE_TITLE}</strong> {PRODUCTION_NOTICE}</p>
      <p className="figure-display-notice">Please note: Figures shown in the photos are for display purposes only and are not included.</p>
      {product.keyringIncluded ? <p>A complimentary keyring loop is included with each charm.</p> : null}
      {variant && isVariantPurchasable(product, variant) ? <OrderForm product={product} selectedVariant={variant} paypalEnvironment="live" /> : null}
      <ProductInquiry product={product} variant={variant} />
    </div>
  </section>;
}
