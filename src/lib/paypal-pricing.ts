import type { ProductWithShipping } from "@/data/products";

const ADDITIONAL_ITEM_SHIPPING = 4.99;

export function calculateCheckoutAmounts(
  product: ProductWithShipping,
  quantity: number
) {
  const itemSubtotal = product.price * quantity;
  const shippingAmount =
    product.shipping + Math.max(0, quantity - 1) * ADDITIONAL_ITEM_SHIPPING;
  const totalAmount = itemSubtotal + shippingAmount;

  return {
    itemSubtotal: itemSubtotal.toFixed(2),
    shippingAmount: shippingAmount.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
    currency: product.currency,
  };
}
