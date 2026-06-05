import { SiteFooter } from "@/components/site-footer";
import { OrderForm } from "@/components/order-form";
import { getProductBySlug } from "@/data/products";
import { siteDescription, siteName } from "@/data/site";

type PageProps = {
  searchParams: Promise<{ product?: string }>;
};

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

export default async function OrderPage({ searchParams }: PageProps) {
  const { product: slug } = await searchParams;
  const product = slug ? getProductBySlug(slug) : undefined;

  return (
    <main className="min-h-screen bg-[#fcfbf7] text-stone-950">
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 space-y-3">
          <h1 className="text-3xl font-semibold sm:text-4xl">Order Form</h1>
          <p className="text-sm leading-6 text-stone-600">
            Worldwide shipping available. Shipping fee will be confirmed after
            order request.
          </p>
        </div>
        <OrderForm
          productName={product?.name ?? ""}
          price={product ? `From ${product.currency} ${product.priceFrom}` : ""}
        />
      </section>

      <SiteFooter />
    </main>
  );
}
