import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { siteDescription, siteName } from "@/data/site";

export const metadata = {
  title: siteName,
  description: siteDescription,
};

export default function PayPalCancelPage() {
  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6">
          <h1 className="text-3xl font-semibold sm:text-4xl">Payment Canceled</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            The PayPal checkout was canceled before payment was completed.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/order"
              className="rounded-[8px] bg-stone-950 px-5 py-3 text-sm font-semibold text-white"
            >
              Try again
            </Link>
            <Link
              href="/"
              className="rounded-[8px] border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-950"
            >
              Home
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
