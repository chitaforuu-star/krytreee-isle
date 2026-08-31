import { ContactLinks } from "@/components/contact-links";

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-[#fcfbf7]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-sm text-stone-600">
          Worldwide shipping available. Shipping is calculated during secure
          PayPal checkout.
        </p>
        <div className="mt-4">
          <ContactLinks
            className="flex flex-wrap gap-3 text-sm font-semibold"
            linkClassName="rounded-[8px] border border-stone-200 bg-[#faf9f4] px-4 py-2 text-stone-900"
          />
        </div>
      </div>
    </footer>
  );
}
