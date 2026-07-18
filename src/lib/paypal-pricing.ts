import { PAYPAL_PRODUCT } from "@/lib/paypal-product";

export function calculateCheckoutAmounts(quantity: number) {
  const itemSubtotal = PAYPAL_PRODUCT.unitPrice * quantity;
  const shippingAmount = PAYPAL_PRODUCT.shipping + Math.max(0, quantity - 1) * 4.99;
  const totalAmount = itemSubtotal + shippingAmount;

  return {
    itemSubtotal: itemSubtotal.toFixed(2),
    shippingAmount: shippingAmount.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
    currency: PAYPAL_PRODUCT.currency,
  };
}
