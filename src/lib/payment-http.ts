import { NextResponse } from "next/server";
import { PaymentError, hash } from "./payment-domain";
export const OWNER_COOKIE = "krytreee_checkout";
export function ownerToken(request: Request) {
  const value = request.headers.get("cookie")?.split(";").map((c) => c.trim()).find((c) => c.startsWith(OWNER_COOKIE + "="))?.slice(OWNER_COOKIE.length + 1);
  return value && /^[0-9a-f]{64}$/.test(value) ? value : null;
}
export function ownerHash(request: Request) { const token = ownerToken(request); return token ? hash(token) : undefined; }
export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== paymentOrigin(request) || request.headers.get("sec-fetch-site") === "cross-site") throw new PaymentError("REQUEST_NOT_ALLOWED", 403);
}
export function paymentOrigin(request: Request) {
  const incoming = new URL(request.url);
  // Next may normalize request.url to localhost internally. Validate the actual
  // Host against the configured site instead of trusting forwarded headers.
  const authority = request.headers.get("host") ?? incoming.host;
  if (!authority || /[\s\\/@?#,]/.test(authority)) throw new PaymentError("REQUEST_NOT_ALLOWED", 403);
  const configured = process.env.SITE_URL?.trim();
  if (configured) {
    const trusted = new URL(configured);
    if (trusted.host !== authority.toLowerCase() || trusted.username || trusted.password || trusted.pathname !== "/" || trusted.search || trusted.hash || !["http:", "https:"].includes(trusted.protocol) || (process.env.NODE_ENV === "production" && trusted.protocol !== "https:")) throw new PaymentError("REQUEST_NOT_ALLOWED", 403);
    return trusted.origin;
  }
  const external = new URL(`${incoming.protocol}//${authority}`);
  if (external.host !== authority.toLowerCase() || process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(external.hostname)) throw new PaymentError("SITE_NOT_CONFIGURED", 503);
  return external.origin;
}
export async function limitedBody(request: Request, maximum: number) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maximum) { await reader.cancel(); throw new PaymentError("REQUEST_TOO_LARGE", 413); }
    chunks.push(value);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}
export async function jsonBody(request: Request) {
  sameOrigin(request);
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new PaymentError("INVALID_CONTENT_TYPE", 415);
  const body = await limitedBody(request, 4096);
  try { const parsed = JSON.parse(body); if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") throw Error(); return parsed; }
  catch { throw new PaymentError("INVALID_REQUEST", 400); }
}
export function paymentFailure(error: unknown) {
  const code = error instanceof PaymentError ? error.code : "PAYMENT_SERVICE_UNAVAILABLE";
  const status = error instanceof PaymentError ? error.httpStatus : 503;
  return NextResponse.json({ error: code, doNotRepay: ![400, 403, 404, 415].includes(status) }, { status, headers: { "Cache-Control": "no-store" } });
}
