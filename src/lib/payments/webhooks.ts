import type Stripe from "stripe";
import { readEnv } from "./env";
import { getPayPalAccessToken, paypalApiBase } from "./paypal";
import { getStripeClient } from "./stripe";

/**
 * Verifies a Stripe webhook signature against the raw request body. Never pass
 * a JSON-parsed object here: re-serializing breaks the signature.
 */
export function verifyStripeWebhook(rawBody: string, signature: string | null): Stripe.Event {
  const secret = readEnv("STRIPE_WEBHOOK_SECRET");
  if (!secret) throw new Error("PAYMENTS_NOT_CONFIGURED");
  if (!signature) throw new Error("MISSING_SIGNATURE");
  return getStripeClient().webhooks.constructEvent(rawBody, signature, secret);
}

export interface PayPalWebhookHeaders {
  authAlgo: string | null;
  certUrl: string | null;
  transmissionId: string | null;
  transmissionSig: string | null;
  transmissionTime: string | null;
}

/**
 * Verifies a PayPal webhook by calling PayPal's verify-webhook-signature API.
 * Set PAYPAL_WEBHOOK_ID from the PayPal developer dashboard.
 */
export async function verifyPayPalWebhook(
  rawBody: string,
  headers: PayPalWebhookHeaders
): Promise<boolean> {
  const webhookId = readEnv("PAYPAL_WEBHOOK_ID");
  if (!webhookId) throw new Error("PAYMENTS_NOT_CONFIGURED");
  if (
    !headers.authAlgo ||
    !headers.certUrl ||
    !headers.transmissionId ||
    !headers.transmissionSig ||
    !headers.transmissionTime
  ) {
    return false;
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return false;
  }

  const token = await getPayPalAccessToken();
  const response = await fetch(`${paypalApiBase()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      auth_algo: headers.authAlgo,
      cert_url: headers.certUrl,
      transmission_id: headers.transmissionId,
      transmission_sig: headers.transmissionSig,
      transmission_time: headers.transmissionTime,
      webhook_id: webhookId,
      webhook_event: event,
    }),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const payload = (await response.json()) as { verification_status?: string };
  return payload.verification_status === "SUCCESS";
}
