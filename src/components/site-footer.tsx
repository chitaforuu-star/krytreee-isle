import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/data/contact";
import { siteName } from "@/data/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link href="/" aria-label="Krytreee home"><Image src="/brand/krytreee-logo.png" alt="Krytreee" width={600} height={290} sizes="180px" /></Link>
        <p>Tiny worlds, made with love.</p>
      </div>
      <nav className="footer-column" aria-label="Shop"><h2>SHOP</h2><Link href="/shop?view=best">Best Picks</Link><Link href="/shop?view=new">New Arrivals</Link><Link href="/shop">All Products</Link></nav>
      <nav className="footer-column" aria-label="Customer care"><h2>CUSTOMER CARE</h2><Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link></nav>
      <nav className="footer-column" aria-label="Follow us"><h2>FOLLOW US</h2><a href={siteConfig.instagram} target="_blank" rel="noopener noreferrer">Instagram</a><a href={siteConfig.tiktok} target="_blank" rel="noopener noreferrer">TikTok</a><a href={`mailto:${siteConfig.email}`}>Email</a><a href={siteConfig.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a></nav>
    </div>
    <div className="footer-legal"><div><Link href="/copyright">Copyright &amp; Intellectual Property</Link></div><p>© {year} {siteName}. All rights reserved.</p></div>
  </footer>;
}
