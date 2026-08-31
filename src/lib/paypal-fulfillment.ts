import "server-only";

import {
  DEFAULT_PRODUCT_ID,
  getProductById,
  getProductWithShippingById,
  type Product,
  type ProductWithShipping,
} from "@/data/products";
import { calculateCheckoutAmounts } from "@/lib/paypal-pricing";
import type { PaypalOrderDetails } from "@/lib/paypal-server";
import type { PaypalOrderRecord, ShippingAddress } from "@/lib/paypal-order-store";

type PaypalCustomId = {
  internalOrderId?: unknown;
  productId?: unknown;
  productSlug?: unknown;
  quantity?: unknown;
};

function hasConfiguredShipping(
  product: Product | null | undefined
): product is ProductWithShipping {
  return product?.shipping !== null && product?.shipping !== undefined;
}

function parseCustomId(customId?: string) {
  if (!customId) {
    return null;
  }

  try {
    const parsed = JSON.parse(customId) as unknown;
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as PaypalCustomId)
      : null;
  } catch {
    return null;
  }
}

function getOrderQuantity(details: PaypalOrderDetails) {
  const customId = details.purchase_units?.[0]?.custom_id;
  if (!customId) {
    return 1;
  }

  const parsed = parseCustomId(customId);
  const quantity = Number(parsed?.quantity);
  if (Number.isInteger(quantity) && quantity >= 1 && quantity <= 4) {
    return quantity;
  }

  return null;
}

export function getInternalOrderIdFromCustomId(customId?: string) {
  if (!customId) {
    return null;
  }

  const internalOrderId = parseCustomId(customId)?.internalOrderId;
  return typeof internalOrderId === "string" && internalOrderId.trim()
    ? internalOrderId.trim()
    : null;
}

function getProductForOrder(
  details: PaypalOrderDetails,
  existing: PaypalOrderRecord | null
) {
  const customId = details.purchase_units?.[0]?.custom_id;
  const parsed = parseCustomId(customId);
  const productId = parsed?.productId;
  const productSlug = parsed?.productSlug;

  if (typeof productId === "string" && typeof productSlug === "string") {
    const product = getProductById(productId);
    return product?.slug === productSlug ? product : null;
  }

  const isLegacyCustomId =
    parsed &&
    typeof parsed.internalOrderId === "string" &&
    parsed.internalOrderId.trim() &&
    !("productId" in parsed) &&
    !("productSlug" in parsed);

  if (!isLegacyCustomId) {
    return null;
  }

  // Orders created before multi-product support used this fixed item format.
  const legacyProduct = getProductById(DEFAULT_PRODUCT_ID);
  return existing?.productName === legacyProduct?.name ? legacyProduct : null;
}

function normalizeShippingAddress(
  address: ShippingAddress | null | undefined,
  recipientName?: string | null
) {
  if (!address) {
    return null;
  }

  return {
    name: recipientName ?? address.name ?? null,
    address_line_1: address.address_line_1 ?? null,
    address_line_2: address.address_line_2 ?? null,
    admin_area_2: address.admin_area_2 ?? null,
    admin_area_1: address.admin_area_1 ?? null,
    postal_code: address.postal_code ?? null,
    country_code: address.country_code ?? null,
  };
}

function getFulfillmentShippingAddress(details: PaypalOrderDetails) {
  const shipping = details.purchase_units?.[0]?.shipping;
  return normalizeShippingAddress(shipping?.address, shipping?.name?.full_name);
}

function hasFulfillmentShippingAddress(address: ShippingAddress | null) {
  return Boolean(
    address?.name?.trim() &&
      address.address_line_1?.trim() &&
      address.admin_area_2?.trim() &&
      address.country_code?.trim()
  );
}

export function getPreferredFulfillmentShippingAddress(input: {
  primary: PaypalOrderDetails;
  fallback?: PaypalOrderDetails | null;
}) {
  const primaryAddress = getFulfillmentShippingAddress(input.primary);

  if (hasFulfillmentShippingAddress(primaryAddress)) {
    return primaryAddress;
  }

  return input.fallback
    ? getFulfillmentShippingAddress(input.fallback)
    : primaryAddress;
}

function formatBuyerName(details: PaypalOrderDetails) {
  const payerName = [
    details.payer?.name?.given_name,
    details.payer?.name?.surname,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    payerName ||
    details.purchase_units?.[0]?.shipping?.name?.full_name ||
    null
  );
}

export function validateCompletedCapture(input: {
  existing: PaypalOrderRecord | null;
  details: PaypalOrderDetails;
  shippingAddress?: ShippingAddress | null;
}) {
  const purchaseUnit = input.details.purchase_units?.[0];
  const capture = purchaseUnit?.payments?.captures?.[0] ?? null;
  const captureId = capture?.id ?? null;
  const paypalCaptureAmount = capture?.amount?.value ?? null;
  const paypalCaptureCurrency = capture?.amount?.currency_code ?? null;
  const parsedQuantity = getOrderQuantity(input.details);
  const quantity = parsedQuantity ?? 1;
  const catalogProduct = getProductForOrder(input.details, input.existing);
  const product = hasConfiguredShipping(catalogProduct) ? catalogProduct : null;
  const fallbackProduct = getProductWithShippingById(DEFAULT_PRODUCT_ID)!;
  const expectedAmounts = calculateCheckoutAmounts(
    product ?? fallbackProduct,
    quantity
  );
  const shippingAddress =
    input.shippingAddress ?? getFulfillmentShippingAddress(input.details);

  if (!input.existing) {
    return {
      ok: false as const,
      errorMessage: "Order record was not found in the database.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (!parsedQuantity || !product) {
    return {
      ok: false as const,
      errorMessage: "PayPal order does not contain a valid product or quantity.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (input.existing.productName !== product.name) {
    return {
      ok: false as const,
      errorMessage: "PayPal product does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  const paypalItemName = purchaseUnit?.items?.[0]?.name;
  if (paypalItemName && paypalItemName !== product.name) {
    return {
      ok: false as const,
      errorMessage: "PayPal product name does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (input.details.id !== input.existing.paypalOrderId) {
    return {
      ok: false as const,
      errorMessage: "PayPal order ID does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (quantity !== input.existing.quantity) {
    return {
      ok: false as const,
      errorMessage: "Captured quantity does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if ((capture?.status ?? input.details.status) !== "COMPLETED") {
    return {
      ok: false as const,
      errorMessage: "PayPal capture did not complete successfully.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (paypalCaptureCurrency !== expectedAmounts.currency) {
    return {
      ok: false as const,
      errorMessage: "PayPal capture currency does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (paypalCaptureAmount !== expectedAmounts.totalAmount) {
    return {
      ok: false as const,
      errorMessage: "PayPal capture amount does not match the stored order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "CAPTURE_MISMATCH" as const,
    };
  }

  if (!hasFulfillmentShippingAddress(shippingAddress)) {
    return {
      ok: false as const,
      errorMessage:
        "PayPal did not return a complete shipping address for this physical-goods order.",
      captureId,
      paypalCaptureAmount,
      paypalCaptureCurrency,
      quantity,
      expectedAmounts,
      failureStatus: "SHIPPING_ADDRESS_MISSING" as const,
    };
  }

  return {
    ok: true as const,
    captureId,
    paypalCaptureAmount,
    paypalCaptureCurrency,
    quantity,
    expectedAmounts,
    product,
    failureStatus: null,
  };
}

export function buildCompletedOrderRecord(input: {
  internalOrderId: string;
  details: PaypalOrderDetails;
  product: ProductWithShipping;
  createdAt: string;
  existing?: PaypalOrderRecord | null;
  shippingAddress?: ShippingAddress | null;
}) {
  const quantity = getOrderQuantity(input.details) ?? input.existing?.quantity ?? 1;
  const amounts = calculateCheckoutAmounts(input.product, quantity);
  const capture = input.details.purchase_units?.[0]?.payments?.captures?.[0];
  const shippingAddress =
    input.shippingAddress ?? getFulfillmentShippingAddress(input.details);

  return {
    internalOrderId: input.internalOrderId,
    paypalOrderId: input.details.id,
    captureId: capture?.id ?? null,
    paymentStatus: capture?.status ?? input.details.status ?? "UNKNOWN",
    productName: input.product.name,
    quantity,
    itemSubtotal: amounts.itemSubtotal,
    shippingAmount: amounts.shippingAmount,
    totalAmount: amounts.totalAmount,
    currency: amounts.currency,
    paypalCaptureAmount: capture?.amount?.value ?? null,
    paypalCaptureCurrency: capture?.amount?.currency_code ?? null,
    buyerName: formatBuyerName(input.details),
    buyerEmail: input.details.payer?.email_address ?? null,
    shippingAddress,
    createdAt: input.existing?.createdAt ?? input.createdAt,
    updatedAt: new Date().toISOString(),
  } satisfies PaypalOrderRecord;
}

export function buildPendingOrderRecord(input: {
  internalOrderId: string;
  paypalOrderId: string;
  product: ProductWithShipping;
  quantity: number;
  createdAt: string;
}) {
  const amounts = calculateCheckoutAmounts(input.product, input.quantity);

  return {
    internalOrderId: input.internalOrderId,
    paypalOrderId: input.paypalOrderId,
    captureId: null,
    paymentStatus: "CREATED",
    productName: input.product.name,
    quantity: input.quantity,
    itemSubtotal: amounts.itemSubtotal,
    shippingAmount: amounts.shippingAmount,
    totalAmount: amounts.totalAmount,
    currency: amounts.currency,
    paypalCaptureAmount: null,
    paypalCaptureCurrency: null,
    buyerName: null,
    buyerEmail: null,
    shippingAddress: null,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  } satisfies PaypalOrderRecord;
}
