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
    <main className="min-h-screen bg-white text-neutral-900">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-medium sm:text-4xl">FAQ</h1>
        <div className="mt-6 grid gap-4">
          {faqItems.map((item) => (
            <div key={item.question} className="faq-item">
              <p className="font-semibold">{item.question}</p>
              <p className="mt-2 text-sm leading-6 text-neutral-600">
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
