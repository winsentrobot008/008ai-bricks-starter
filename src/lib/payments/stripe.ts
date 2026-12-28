import Stripe from "stripe";
import type { Currency } from "./currencies";
import { readEnv } from "./env";
import { resolvePlanPrice } from "./pricing";

export function isStripeConfigured(): boolean {
  return Boolean(readEnv("STRIPE_SECRET_KEY"));
}

export function getStripeClient(): Stripe {
  const key = readEnv("STRIPE_SECRET_KEY");
  if (!key) throw new Error("PAYMENTS_NOT_CONFIGURED");
  return new Stripe(key);
}

export interface StripeCheckoutInput {
  planId: string;
  currency: Currency;
  successUrl: string;
  cancelUrl: string;
}

/**
 * Creates a Stripe-hosted Checkout Session for one plan in one of
 * USD / EUR / SEK. When a currency-specific Price ID env var is configured it
 * is used; otherwise an inline one-time price is built from pricing.json.
 */
export async function createStripeCheckoutSession(input: StripeCheckoutInput) {
  const price = resolvePlanPrice(input.planId, input.currency);
  const priceId = readEnv(price.priceIdEnv);
  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
    ? { price: priceId, quantity: 1 }
    : {
        price_data: {
          currency: price.currency.toLowerCase(),
          unit_amount: price.amountMinor,
          product_data: { name: `${price.planId} (${price.currency})` },
        },
        quantity: 1,
      };

  return getStripeClient().checkout.sessions.create({
    mode: "payment",
    line_items: [lineItem],
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    client_reference_id: price.planId,
    metadata: { plan: price.planId, currency: price.currency },
  });
}
