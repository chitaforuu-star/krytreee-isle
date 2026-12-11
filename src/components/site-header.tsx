import Image from "next/image";
import Link from "next/link";
import { contactLinks } from "@/data/contact";
import { MainNavigation } from "@/components/main-navigation";

export function SiteHeader() {
  const socials = contactLinks.filter((item) => ["instagram", "tiktok"].includes(item.id));

  return (
    <>
    <header className="site-header">
      <div className="utility-bar">
        <div className="utility-links">
          {socials.map((item) => <a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer">{item.label}</a>)}
        </div>
        <p className="utility-note">Tiny worlds, made with love.</p>
        <Link className="utility-contact" href="/contact">Contact</Link>
      </div>
      <div className="brand-row">
        <Link href="/" className="brand-logo" aria-label="Krytreee home">
          <Image src="/brand/krytreee-logo.png" alt="Krytreee" width={600} height={290} priority sizes="(max-width: 600px) 160px, 220px" />
        </Link>
      </div>
    </header>
    <MainNavigation />
    </>
  );
}
