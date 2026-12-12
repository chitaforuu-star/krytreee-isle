import { redirect } from "next/navigation";
import { getProductBySlug } from "@/data/products";
export default async function OrderPage({ searchParams }: { searchParams?: Promise<{ product?: string }> }) {
  const params = searchParams ? await searchParams : undefined;
  const product = params?.product ? getProductBySlug(params.product) : undefined;
  redirect(product?.active ? `/products/${product.slug}` : "/shop");
}
