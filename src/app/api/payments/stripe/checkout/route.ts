import { NextResponse } from "next/server";
import { isCurrency } from "@/lib/payments/currencies";
import { resolvePlanPrice } from "@/lib/payments/pricing";
import { createStripeCheckoutSession, isStripeConfigured } from "@/lib/payments/stripe";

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

  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
  }

  const origin = siteOrigin(request);
  try {
    const session = await createStripeCheckoutSession({
      planId,
      currency,
      successUrl: `${origin}/checkout/success?provider=stripe`,
      cancelUrl: `${origin}/checkout/cancel?provider=stripe`,
    });
    if (!session.url) throw new Error("CHECKOUT_FAILED");
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "PAYMENTS_NOT_CONFIGURED") {
      return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 502 });
  }
}
