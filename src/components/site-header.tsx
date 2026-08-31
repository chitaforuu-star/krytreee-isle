import Link from "next/link";
import { siteName } from "@/data/site";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-[#fcfbf7]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="text-lg font-semibold text-stone-950 sm:text-xl">
          {siteName}
        </Link>
        <Link
          href="/shop"
          className="text-sm font-semibold text-stone-700 underline underline-offset-4"
        >
          Shop
        </Link>
      </div>
    </header>
  );
}
