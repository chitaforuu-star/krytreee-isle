import { SiteFooter } from "@/components/site-footer";
import { faqItems } from "@/components/faq-list";
import { siteDescription, siteName } from "@/data/site";

export const metadata = {
  title: siteName,
  description: siteDescription,
  openGraph: {
    title: siteName,
    description: siteDescription,
    siteName,
    type: "website",
  },
};

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold sm:text-4xl">FAQ</h1>
        <div className="mt-6 grid gap-4">
          {faqItems.map((item) => (
            <div key={item.question} className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5">
              <p className="font-semibold">{item.question}</p>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
