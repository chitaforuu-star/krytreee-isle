import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { OWNER_COOKIE, ownerToken, sameOrigin, paymentFailure } from "@/lib/payment-http";
import { paymentAvailabilityDiagnostic } from "@/lib/payment-runtime";
import { DISPLAY_ONLY_RELEASE } from "@/data/store-mode";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const diagnostic = DISPLAY_ONLY_RELEASE ? { available: false, environment: "sandbox" as const, category: "DISPLAY_ONLY_BLOCKED" as const } : paymentAvailabilityDiagnostic();
    if (!diagnostic.available) console.warn("[payment-session]", { category: diagnostic.category, vercelEnv: process.env.VERCEL_ENV ?? "unknown" });
    const response = NextResponse.json({ available: diagnostic.available, environment: diagnostic.environment }, { headers: { "Cache-Control": "no-store" } });
    if (!ownerToken(request)) response.cookies.set(OWNER_COOKIE, randomBytes(32).toString("hex"), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
    return response;
  } catch (error) { return paymentFailure(error); }
}
