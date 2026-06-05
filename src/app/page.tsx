import Link from "next/link";
import { ContactLinks } from "@/components/contact-links";
import { heroDescription, heroSubtitle, siteName } from "@/data/site";
import { products } from "@/data/products";
import { ProductCard } from "@/components/product-card";
import { SiteFooter } from "@/components/site-footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl space-y-5">
          <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">
            {siteName}
          </h1>
          <p className="text-xl font-medium text-stone-700 sm:text-2xl">
            {heroSubtitle}
          </p>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">
            {heroDescription}
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#products"
              className="rounded-[8px] bg-stone-950 px-5 py-3 text-sm font-semibold text-white"
            >
              Shop Now
            </a>
            <Link
              href="/order"
              className="rounded-[8px] border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-950"
            >
              Order form
            </Link>
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Products</h2>
            <p className="mt-2 text-sm text-stone-600">
              Worldwide shipping available. Shipping fee will be confirmed
              after order request.
            </p>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-4 rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 text-sm font-medium leading-7 text-stone-700 sm:grid-cols-5">
          <span>Choose a piece</span>
          <span>Submit order request</span>
          <span>Confirm shipping fee</span>
          <span>Payment</span>
          <span>Worldwide shipping</span>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold">FAQ</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5">
            <p className="font-semibold">How do I order?</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Choose a piece and submit the order form. I&apos;ll confirm
              availability, shipping fee, and payment details.
            </p>
          </div>
          <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5">
            <p className="font-semibold">Is shipping included?</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              No. Shipping is calculated separately based on your country and
              postal code.
            </p>
          </div>
          <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5">
            <p className="font-semibold">How do I pay?</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Payment details will be sent after your order request is
              confirmed.
            </p>
          </div>
          <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5">
            <p className="font-semibold">Are all pieces handmade?</p>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Yes. Small handmade differences may appear in each piece.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold">Contact</h2>
        <div className="mt-5">
          <ContactLinks />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
