export function cents(value: string | number): number {
  const string = typeof value === "number" ? value.toFixed(2) : value;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(string)) throw new Error("INVALID_MONEY");
  const [whole, fraction = ""] = string.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export const money = (value: number) => (value / 100).toFixed(2);
export const FIRST_ITEM_SHIPPING_CENTS = 899;
export const ADDITIONAL_ITEM_SHIPPING_CENTS = 299;
import { shippingZoneForCountry } from "./shipping-zones";
export function amounts(unitPrice: number, quantity: number, countryCode = "US") {
  if (!Number.isSafeInteger(unitPrice) || unitPrice <= 0) throw new Error("INVALID_UNIT_CENTS");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) throw new Error("INVALID_QUANTITY");
  const subtotal = unitPrice * quantity;
  const zone = shippingZoneForCountry(countryCode);
  if (!zone) throw new Error("DESTINATION_UNSUPPORTED");
  const shipping = zone.firstItemCents + (quantity - 1) * zone.additionalItemCents;
  return { itemSubtotal: money(subtotal), shippingAmount: money(shipping), totalAmount: money(subtotal + shipping), currency: "USD" as const };
}
