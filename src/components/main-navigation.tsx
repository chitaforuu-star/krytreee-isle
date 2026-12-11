"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function NavigationLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view");
  const links = [
    { label: "BEST", href: "/shop?view=best", active: pathname === "/shop" && view === "best" },
    { label: "NEW", href: "/shop?view=new", active: pathname === "/shop" && view === "new" },
    { label: "PRODUCTS", href: "/shop", active: pathname === "/shop" && !view },
  ];

  return <nav className="main-nav" aria-label="Main navigation">
    {links.map((link) => <Link key={link.label} href={link.href} aria-current={link.active ? "page" : undefined} className={link.active ? "active" : undefined}>{link.label}</Link>)}
  </nav>;
}

export function MainNavigation() {
  return <Suspense fallback={<nav className="main-nav" aria-label="Main navigation"><Link href="/shop?view=best">BEST</Link><Link href="/shop?view=new">NEW</Link><Link href="/shop">PRODUCTS</Link></nav>}><NavigationLinks /></Suspense>;
}
