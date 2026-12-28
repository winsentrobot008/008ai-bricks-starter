import type { Currency } from "./currencies";
import { readEnv } from "./env";
import { resolvePlanPrice } from "./pricing";

export function paypalApiBase(): string {
  return readEnv("PAYPAL_API_BASE") || "https://api-m.sandbox.paypal.com";
}

export function isPayPalConfigured(): boolean {
  return Boolean(readEnv("PAYPAL_CLIENT_ID") && readEnv("PAYPAL_CLIENT_SECRET"));
}

export async function getPayPalAccessToken(): Promise<string> {
  const clientId = readEnv("PAYPAL_CLIENT_ID");
  const clientSecret = readEnv("PAYPAL_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("PAYMENTS_NOT_CONFIGURED");

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(`${paypalApiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("PAYPAL_AUTH_FAILED");
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("PAYPAL_AUTH_FAILED");
  return payload.access_token;
}

export interface PayPalOrderInput {
  planId: string;
  currency: Currency;
  returnUrl: string;
  cancelUrl: string;
}

/** Creates a PayPal v2 order for one plan in one of USD / EUR / SEK. */
export async function createPayPalOrder(input: PayPalOrderInput) {
  const price = resolvePlanPrice(input.planId, input.currency);
  const token = await getPayPalAccessToken();
  const value = (price.amountMinor / 100).toFixed(2);

  const response = await fetch(`${paypalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: price.planId,
          description: `${price.planId} (${price.currency})`,
          amount: { currency_code: price.currency, value },
        },
      ],
      application_context: {
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
        user_action: "PAY_NOW",
      },
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("PAYPAL_ORDER_FAILED");

  const payload = (await response.json()) as {
    id?: string;
    links?: Array<{ rel?: string; href?: string }>;
  };
  const approveUrl = payload.links?.find((link) => link.rel === "approve")?.href;
  if (!payload.id || !approveUrl) throw new Error("PAYPAL_ORDER_INVALID");
  return { id: payload.id, approveUrl };
}

/** Captures an approved PayPal order. Call this from your return route. */
export async function capturePayPalOrder(orderId: string) {
  const token = await getPayPalAccessToken();
  const response = await fetch(
    `${paypalApiBase()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );
  if (!response.ok) throw new Error("PAYPAL_CAPTURE_FAILED");
  return (await response.json()) as unknown;
}
