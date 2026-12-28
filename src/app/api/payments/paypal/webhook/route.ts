import { NextResponse } from "next/server";
import { verifyPayPalWebhook } from "@/lib/payments/webhooks";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = await request.text();

  try {
    const verified = await verifyPayPalWebhook(rawBody, {
      authAlgo: request.headers.get("paypal-auth-algo"),
      certUrl: request.headers.get("paypal-cert-url"),
      transmissionId: request.headers.get("paypal-transmission-id"),
      transmissionSig: request.headers.get("paypal-transmission-sig"),
      transmissionTime: request.headers.get("paypal-transmission-time"),
    });
    if (!verified) {
      return NextResponse.json({ error: "INVALID_WEBHOOK" }, { status: 400 });
    }

    const event = JSON.parse(rawBody) as { event_type?: string };
    switch (event.event_type) {
      case "CHECKOUT.ORDER.APPROVED":
        // Capture the approved order server-side, or wait for the capture event.
        break;
      case "PAYMENT.CAPTURE.COMPLETED":
        // Fulfil the order here after checking the capture id is not processed yet.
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
