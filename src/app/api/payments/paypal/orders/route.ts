import { NextResponse } from "next/server";
import { isCurrency } from "@/lib/payments/currencies";
import { createPayPalOrder, isPayPalConfigured } from "@/lib/payments/paypal";
import { resolvePlanPrice } from "@/lib/payments/pricing";

export const runtime = "nodejs";

function siteOrigin(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return /^https?:\/\//i.test(configured) ? configured : `https://${configured}`;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { planId, currency } = (body ?? {}) as { planId?: unknown; currency?: unknown };
  if (typeof planId !== "string" || !isCurrency(currency)) {
    return NextResponse.json({ error: "INVALID_CHECKOUT_REQUEST" }, { status: 400 });
  }

  try {
    resolvePlanPrice(planId, currency);
  } catch {
    return NextResponse.json({ error: "INVALID_CHECKOUT_REQUEST" }, { status: 400 });
  }

  if (!isPayPalConfigured()) {
    return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
  }

  const origin = siteOrigin(request);
  try {
    const order = await createPayPalOrder({
      planId,
      currency,
      returnUrl: `${origin}/pricing?status=success&provider=paypal`,
      cancelUrl: `${origin}/pricing?status=cancelled&provider=paypal`,
    });
    return NextResponse.json(order);
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "PAYMENTS_NOT_CONFIGURED") {
      return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 502 });
  }
}
