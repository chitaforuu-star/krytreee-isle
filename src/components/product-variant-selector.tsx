"use client";

import Image from "next/image";
import { isVariantPurchasable, type Product, type ProductVariant } from "@/data/products";
import { DISPLAY_ONLY_RELEASE } from "@/data/store-mode";

export function ProductVariantSelector({ product, selectedId, onSelect }: {
  product: Product;
  selectedId: string | null;
  onSelect: (variant: ProductVariant) => void;
}) {
  if (!product.variantOption) return null;
  return <fieldset className="variant-selector">
    <legend>{product.variantOption} <span>(required)</span></legend>
    {product.variantOption === "Figure Type" ? <p>Please select the correct figure type before ordering.</p> : null}
    <div className="variant-options">
      {product.variants?.map((variant) => <label key={variant.id} className={selectedId === variant.id ? "variant-option selected" : "variant-option"}>
        <input aria-label={`${variant.label} ${variant.price === null ? "Price to be confirmed" : `${product.currency} ${variant.price.toFixed(2)}`}`} type="radio" name={`variant-${product.id}`} value={variant.id} checked={selectedId === variant.id} onChange={(event) => { const next = product.variants?.find((item) => item.id === event.currentTarget.value); if (next) onSelect(next); }} onInput={(event) => { const next = product.variants?.find((item) => item.id === event.currentTarget.value); if (next) onSelect(next); }} onMouseDown={() => onSelect(variant)} required />
        {variant.images[0] ? <span className="variant-thumbnail"><Image src={variant.images[0]} alt={`${product.name} — ${variant.label}`} fill sizes="88px" /></span> : <span className="variant-thumbnail variant-image-pending">Photo pending</span>}
        <strong>{variant.label}</strong>
        <span>{variant.price === null ? "Price to be confirmed" : `${product.currency} ${variant.price.toFixed(2)}`}</span>
        <small>{variant.status === "sold-out" ? "Sold out" : variant.status === "hidden" ? "Unavailable" : DISPLAY_ONLY_RELEASE || !isVariantPurchasable(product, variant) ? "Request by inquiry" : ""}</small>
      </label>)}
    </div>
  </fieldset>;
}
