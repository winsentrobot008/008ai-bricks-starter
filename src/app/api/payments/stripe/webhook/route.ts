import { NextResponse } from "next/server";
import { verifyStripeWebhook } from "@/lib/payments/webhooks";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  try {
    const event = verifyStripeWebhook(rawBody, signature);
    switch (event.type) {
      case "checkout.session.completed":
        // Fulfil the order here using verified metadata (plan, currency).
        // Persist an idempotency key before granting entitlements.
        break;
      default:
        break;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "PAYMENTS_NOT_CONFIGURED") {
      return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "INVALID_WEBHOOK" }, { status: 400 });
  }
}
