import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductPurchase } from "@/components/product-purchase";
import { ProductCard } from "@/components/product-card";
import { SizeGuide } from "@/components/size-guide";
import { SiteFooter } from "@/components/site-footer";
import { getActiveProducts, getProductBySlug } from "@/data/products";
import { siteDescription, siteName } from "@/data/site";
import { PRODUCTION_NOTICE, PRODUCTION_NOTICE_TITLE } from "@/data/production";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getActiveProducts().map((product) => ({ slug: product.slug }));
}

export function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return params.then(({ slug }) => {
    const product = getProductBySlug(slug);
    return { title: product?.name ?? siteName, description: product?.shortDescription ?? siteDescription, openGraph: { title: product?.name ?? siteName, description: product?.shortDescription ?? siteDescription, siteName, type: "website" } };
  });
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.active || product.status === "hidden") notFound();

  const relatedProducts = getActiveProducts().filter((item) => item.id !== product.id).slice(0, 4);
  const detailImages = [...new Set(product.detailImages ?? [])];
  const hasDetails = true;

  return <main className="product-detail-page">
    <div className="product-detail-container">
      <Link href={`/shop/${product.categorySlug}`} className="product-category-link">{product.category}</Link>
      <ProductPurchase product={product} />

      {(hasDetails || product.shipping !== null) ? <section className="product-content-section">
        <nav className="product-content-nav" aria-label="Product information">
          {hasDetails ? <a href="#details">DETAILS</a> : null}
          <a href="#shipping">SHIPPING</a>
          {product.careInstructions ? <a href="#care-guide">CARE GUIDE</a> : null}
          <Link href="/faq">Q&amp;A</Link>
        </nav>
        {hasDetails ? <div id="details" className="product-content-block">
          <h2>DETAILS</h2>
          {product.description ? <p>{product.description}</p> : null}
          <p><strong>{PRODUCTION_NOTICE_TITLE}</strong></p>
          <p>{PRODUCTION_NOTICE}</p>
          <h3>Size &amp; Compatibility</h3>
          <p>{product.size}</p>
          <SizeGuide tripletAvailable={product.compatibility === "baby-and-triplet-baby-size"} />
          <h3>What’s Included</h3>
          <p>This listing includes the {product.name}.</p>
          {product.keyringIncluded ? <p>A complimentary keyring loop is included with each charm.</p> : null}
          <h3>Figure Not Included</h3>
          <p>Please note: Figures shown in the photos are for display purposes only and are not included.</p>
          {detailImages.map((src) => <Image key={src} src={src} alt={`${product.name} detail`} width={1200} height={1200} className="product-detail-image" />)}
        </div> : null}
        <div id="shipping" className="product-content-block"><h2>SHIPPING</h2><p>Configured shipping: USD 12.99 for the first item and USD 4.99 for each additional item where the destination is enabled. Final shipping and service availability must be confirmed before payment. International transit time varies; no delivery time is guaranteed.</p><p><strong>{PRODUCTION_NOTICE_TITLE}</strong> {PRODUCTION_NOTICE}</p></div>
        {product.careInstructions ? <div id="care-guide" className="product-content-block"><h2>CARE GUIDE</h2><p>{product.careInstructions}</p></div> : null}
      </section> : <nav className="product-content-nav" aria-label="Product information"><Link href="/faq">Q&amp;A</Link></nav>}

      {relatedProducts.length ? <section className="related-products">
        <div className="section-heading"><h2>YOU MAY ALSO LIKE</h2></div>
        <div className="product-grid">{relatedProducts.map((item) => <ProductCard key={item.id} product={item} />)}</div>
      </section> : null}
    </div>
    <SiteFooter />
  </main>;
}
