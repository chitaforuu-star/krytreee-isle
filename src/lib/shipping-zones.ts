export type ShippingZone = {
  id: "zone-a" | "zone-b";
  countries: readonly string[];
  firstItemCents: number;
  additionalItemCents: number;
  label: string;
};

export const SHIPPING_ZONES: readonly ShippingZone[] = [
  { id: "zone-a", countries: ["US", "CA", "GB", "DE", "FR", "NL", "BE", "IT", "ES", "AT", "PL"], firstItemCents: 899, additionalItemCents: 299, label: "International shipping" },
  { id: "zone-b", countries: ["JP", "KR"], firstItemCents: 0, additionalItemCents: 0, label: "Free Shipping" },
];

export function shippingZoneForCountry(countryCode: string | undefined | null) {
  const code = countryCode?.trim().toUpperCase();
  return SHIPPING_ZONES.find((zone) => zone.countries.includes(code ?? "")) ?? null;
}

export function supportedShippingCountries() {
  return SHIPPING_ZONES.flatMap((zone) => [...zone.countries]);
}
