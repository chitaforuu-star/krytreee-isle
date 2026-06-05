import { ContactLinks } from "@/components/contact-links";
import { SiteFooter } from "@/components/site-footer";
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

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold sm:text-4xl">Contact</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          For order questions, custom requests, and shipping confirmation.
        </p>
        <div className="mt-8">
          <ContactLinks />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
