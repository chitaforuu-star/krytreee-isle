import "server-only";

import type { ProductWithShipping } from "@/data/products";
import { calculateCheckoutAmounts } from "@/lib/paypal-pricing";

const PAYPAL_API_BASE_URLS = {
  sandbox: "https://api-m.sandbox.paypal.com",
  live: "https://api-m.paypal.com",
} as const;

const PAYPAL_FETCH_TIMEOUT_MS = 15_000;
const LOCAL_DEVELOPMENT_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export type PaypalOrderDetails = {
  id: string;
  status?: string;
  payer?: {
    name?: {
      given_name?: string;
      surname?: string;
    };
    email_address?: string;
  };
  purchase_units?: Array<{
    shipping?: {
      name?: {
        full_name?: string;
      };
      address?: {
        name?: string;
        address_line_1?: string;
        address_line_2?: string;
        admin_area_2?: string;
        admin_area_1?: string;
        postal_code?: string;
        country_code?: string;
      };
    };
    custom_id?: string;
    items?: Array<{
      name?: string;
    }>;
    amount?: { currency_code?: string; value?: string };
    payments?: {
      captures?: Array<{
        id?: string;
        status?: string;
        amount?: { currency_code?: string; value?: string };
      }>;
    };
  }>;
};

export function getPaypalEnv() {
  return (process.env.PAYPAL_ENV ?? "sandbox").toLowerCase();
}

function getPaypalApiBaseUrl() {
  return getPaypalEnv() === "live"
    ? PAYPAL_API_BASE_URLS.live
    : PAYPAL_API_BASE_URLS.sandbox;
}

function getPaypalClientId() {
  return process.env.PAYPAL_CLIENT_ID ?? "";
}

function getPaypalClientSecret() {
  return process.env.PAYPAL_CLIENT_SECRET ?? "";
}

function normalizeSiteUrl(value: string, source: string) {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${source} must be a valid absolute URL.`);
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${source} must use HTTP or HTTPS.`);
  }

  if (url.username || url.password) {
    throw new Error(`${source} must not include credentials.`);
  }

  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("SITE_URL must use HTTPS in production.");
  }

  return url.origin;
}

function getCheckoutSiteUrl(developmentOrigin?: string) {
  const configuredSiteUrl = process.env.SITE_URL?.trim();
  if (configuredSiteUrl) {
    return normalizeSiteUrl(configuredSiteUrl, "SITE_URL");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (process.env.VERCEL_ENV === "preview" && vercelUrl) {
    return normalizeSiteUrl(`https://${vercelUrl}`, "VERCEL_URL");
  }

  if (process.env.NODE_ENV !== "production" && developmentOrigin) {
    const localUrl = new URL(developmentOrigin);
    if (LOCAL_DEVELOPMENT_HOSTS.has(localUrl.hostname)) {
      return normalizeSiteUrl(localUrl.origin, "local development origin");
    }
  }

  throw new Error("SITE_URL must be configured for PayPal checkout.");
}

function formatMoney(value: number) {
  return value.toFixed(2);
}

function isTimeoutError(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.message.includes("timed out"))
  );
}

async function fetchWithTimeout(input: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PAYPAL_FETCH_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (controller.signal.aborted || isTimeoutError(error)) {
      throw new Error("PayPal request timed out after 15 seconds.");
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function parseQuantity(input: unknown) {
  const quantity = Number(input);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) {
    return null;
  }

  return quantity;
}

export function getCheckoutAmounts(
  product: ProductWithShipping,
  quantity: number
) {
  const amounts = calculateCheckoutAmounts(product, quantity);
  return amounts;
}

function getAccessToken() {
  const clientId = getPaypalClientId();
  const clientSecret = getPaypalClientSecret();

  if (!clientId || !clientSecret) {
    throw new Error(
      "PayPal credentials are missing from the environment."
    );
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );

  const baseUrl = getPaypalApiBaseUrl();

  return fetchWithTimeout(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  }).then(async (response) => {
    const payload = (await response.json().catch(() => null)) as
      | { access_token?: string; error_description?: string; error?: string }
      | null;

    if (!response.ok || !payload?.access_token) {
      const message =
        payload?.error_description ||
        payload?.error ||
        "Unable to authenticate with PayPal.";
      throw new Error(message);
    }

    return payload.access_token;
  });
}

async function paypalFetch<T>(
  path: string,
  init: RequestInit & { accessToken: string }
) {
  const { accessToken, ...requestInit } = init;
  const baseUrl = getPaypalApiBaseUrl();

  const response = await fetchWithTimeout(`${baseUrl}${path}`, {
    ...requestInit,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(requestInit.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as T | null;

  if (!response.ok) {
    const message =
      (payload as { message?: string } | null)?.message ||
      "PayPal request failed.";
    throw new Error(message);
  }

  return payload as T;
}

export async function createPaypalOrder(input: {
  product: ProductWithShipping;
  quantity: number;
  internalOrderId: string;
  developmentOrigin?: string;
}) {
  const accessToken = await getAccessToken();
  const amounts = getCheckoutAmounts(input.product, input.quantity);
  const siteUrl = getCheckoutSiteUrl(input.developmentOrigin);

  const order = await paypalFetch<{
    id: string;
    links?: Array<{ rel?: string; href?: string }>;
  }>("/v2/checkout/orders", {
    method: "POST",
    accessToken,
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: JSON.stringify({
            internalOrderId: input.internalOrderId,
            productId: input.product.id,
            productSlug: input.product.slug,
            quantity: input.quantity,
          }),
          description: `${input.product.name} x${input.quantity}`,
          items: [
            {
              name: input.product.name,
              quantity: String(input.quantity),
              unit_amount: {
                currency_code: amounts.currency,
                value: formatMoney(input.product.price),
              },
              category: "PHYSICAL_GOODS",
            },
          ],
          amount: {
            currency_code: amounts.currency,
            value: amounts.totalAmount,
            breakdown: {
              item_total: {
                currency_code: amounts.currency,
                value: amounts.itemSubtotal,
              },
              shipping: {
                currency_code: amounts.currency,
                value: amounts.shippingAmount,
              },
            },
          },
        },
      ],
      application_context: {
        brand_name: "Krytreee^isle",
        user_action: "PAY_NOW",
        landing_page: "LOGIN",
        shipping_preference: "GET_FROM_FILE",
        return_url: new URL("/order/paypal/success", `${siteUrl}/`).toString(),
        cancel_url: new URL("/order/paypal/cancel", `${siteUrl}/`).toString(),
      },
    }),
  });

  const approvalUrl = order.links?.find((link) => link.rel === "approve")?.href;

  if (!approvalUrl) {
    throw new Error("PayPal approval URL was not returned.");
  }

  return {
    id: order.id,
    approvalUrl,
    amounts,
    quantity: input.quantity,
  };
}

export async function capturePaypalOrder(input: { orderId: string }) {
  const accessToken = await getAccessToken();
  const capture = await paypalFetch<PaypalOrderDetails>(
    `/v2/checkout/orders/${input.orderId}/capture`,
    {
      method: "POST",
      accessToken,
      body: JSON.stringify({}),
    }
  );

  return capture;
}

export async function getPaypalOrderDetails(orderId: string) {
  const accessToken = await getAccessToken();
  return paypalFetch<PaypalOrderDetails>(`/v2/checkout/orders/${orderId}`, {
    method: "GET",
    accessToken,
  });
}

export async function verifyPaypalWebhookSignature(input: {
  event: unknown;
  transmissionId: string;
  transmissionTime: string;
  transmissionSig: string;
  certUrl: string;
  authAlgo: string;
  webhookId: string;
}) {
  const accessToken = await getAccessToken();
  const baseUrl = getPaypalApiBaseUrl();

  const response = await fetchWithTimeout(
    `${baseUrl}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: input.authAlgo,
        cert_url: input.certUrl,
        transmission_id: input.transmissionId,
        transmission_sig: input.transmissionSig,
        transmission_time: input.transmissionTime,
        webhook_id: input.webhookId,
        webhook_event: input.event,
      }),
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | { verification_status?: string; message?: string }
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.message || "Unable to verify the PayPal webhook signature."
    );
  }

  return payload?.verification_status === "SUCCESS";
}

export function extractCaptureDetails(payload: PaypalOrderDetails) {
  const purchaseUnit = payload.purchase_units?.[0];
  const capture = purchaseUnit?.payments?.captures?.[0];
  const buyerName = [
    payload.payer?.name?.given_name,
    payload.payer?.name?.surname,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return {
    paypalOrderId: payload.id,
    captureId: capture?.id ?? null,
    paymentStatus: capture?.status ?? payload.status ?? "UNKNOWN",
    buyerName: buyerName || purchaseUnit?.shipping?.name?.full_name || null,
    buyerEmail: payload.payer?.email_address ?? null,
    shippingAddress: purchaseUnit?.shipping?.address ?? null,
    quantity: 1,
    captureAmount: capture?.amount?.value ?? purchaseUnit?.amount?.value ?? null,
    currency:
      capture?.amount?.currency_code ??
      purchaseUnit?.amount?.currency_code ??
      "USD",
  };
}
