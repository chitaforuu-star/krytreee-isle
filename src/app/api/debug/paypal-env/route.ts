import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getPaypalEnv() {
  const value = process.env.PAYPAL_ENV?.trim().toLowerCase();

  if (value === "sandbox" || value === "live") {
    return value;
  }

  return "missing";
}

function getVercelEnv() {
  const value = process.env.VERCEL_ENV?.trim().toLowerCase();

  if (
    value === "production" ||
    value === "preview" ||
    value === "development"
  ) {
    return value;
  }

  return "unknown";
}

export async function GET() {
  return NextResponse.json({
    hasClientId: Boolean(process.env.PAYPAL_CLIENT_ID?.trim()),
    hasClientSecret: Boolean(process.env.PAYPAL_CLIENT_SECRET?.trim()),
    hasSupabaseUrl: Boolean(process.env.SUPABASE_URL?.trim()),
    hasSupabaseServiceRoleKey: Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    ),
    paypalEnv: getPaypalEnv(),
    vercelEnv: getVercelEnv(),
  });
}
