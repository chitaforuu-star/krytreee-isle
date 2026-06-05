import Link from "next/link";
import { siteName } from "@/data/site";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-[#fcfbf7]">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
        <Link href="/" className="text-lg font-semibold text-stone-950 sm:text-xl">
          {siteName}
        </Link>
      </div>
    </header>
  );
}
