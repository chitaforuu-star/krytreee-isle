"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/data/products";

export function ProductGallery({ product }: { product: Product }) {
  const images = [...new Set(product.galleryImages?.length ? product.galleryImages : [...product.images, ...(product.coverImage ? [product.coverImage] : [])])];
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  if (!images.length) return <div className="detail-gallery-placeholder"><span>{product.shortName ?? product.name}</span></div>;

  function handleTouchEnd(touchEnd: number) {
    if (touchStart === null || images.length < 2) return;
    const distance = touchStart - touchEnd;
    if (Math.abs(distance) > 40) setActiveIndex((index) => (index + (distance > 0 ? 1 : -1) + images.length) % images.length);
    setTouchStart(null);
  }

  return <div className="detail-gallery">
    <div className="detail-gallery-main" onTouchStart={(event) => setTouchStart(event.changedTouches[0]?.clientX ?? null)} onTouchEnd={(event) => handleTouchEnd(event.changedTouches[0]?.clientX ?? 0)}>
      <Image src={images[activeIndex]} alt={`${product.name} — image ${activeIndex + 1}`} fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="detail-main-image" />
    </div>
    {images.length > 1 ? <div className="detail-thumbnails" aria-label="Product images">{images.map((src, index) => <button key={src} type="button" onClick={() => setActiveIndex(index)} aria-label={`Show image ${index + 1}`} aria-pressed={activeIndex === index} className={activeIndex === index ? "selected" : ""}><Image src={src} alt="" fill sizes="84px" /></button>)}</div> : null}
  </div>;
}
