import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { SiteFooter } from "@/components/site-footer";
import { getActiveProducts } from "@/data/products";
import { siteName } from "@/data/site";

export default function Home() {
  const products = getActiveProducts();
  const bestPicks = getActiveProducts().filter((product) => product.isBestPick);
  return <main className="min-h-screen bg-white text-neutral-900">
    <section className="store-section home-section">
      <div className="section-heading"><h1>PRODUCTS</h1><Link href="/shop" className="text-link">View all</Link></div>
      {products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <p className="empty-note">No products are currently available.</p>}
    </section>
    {bestPicks.length ? <section className="store-section">
      <div className="section-heading"><div><p className="eyebrow">CURATED PIECES</p><h2>BEST PICKS</h2></div><Link href="/shop?view=best" className="text-link">View all</Link></div>
      <div className="product-grid">{bestPicks.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section> : null}
    <section className="all-products-link"><p>{siteName} — tiny worlds, made with love.</p><Link href="/shop">ALL PRODUCTS <span aria-hidden="true">→</span></Link></section>
    <SiteFooter />
  </main>;
}
