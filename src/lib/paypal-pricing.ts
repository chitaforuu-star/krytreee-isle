import type { ProductWithShipping } from "@/data/products";

import { amounts, cents } from "./payment-money";

export function calculateCheckoutAmounts(
  product: ProductWithShipping,
  quantity: number,
  countryCode = "US"
) {
  return amounts(cents(product.price), quantity, countryCode);
}
