import rawPricing from "@/config/payments/pricing.json";
import { isCurrency, type Currency } from "./currencies";

export interface PlanConfig {
  id: string;
  labelKey: string;
  prices: Record<Currency, number>;
  priceIdEnv: Record<Currency, string>;
}

const PLANS: readonly PlanConfig[] = rawPricing.plans as PlanConfig[];

export interface ResolvedPlanPrice {
  planId: string;
  currency: Currency;
  amountMinor: number;
  priceIdEnv: string;
}

export function listPlans(): readonly PlanConfig[] {
  return PLANS;
}

/** Resolves one plan in one settlement currency; rejects anything outside USD/EUR/SEK. */
export function resolvePlanPrice(planId: string, currency: Currency): ResolvedPlanPrice {
  if (!isCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  const plan = PLANS.find((item) => item.id === planId);
  if (!plan) throw new Error("UNKNOWN_PLAN");
  const amountMinor = plan.prices[currency];
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) throw new Error("INVALID_PRICE_CONFIG");
  const priceIdEnv = plan.priceIdEnv[currency];
  if (!priceIdEnv) throw new Error("MISSING_PRICE_ENV");
  return { planId: plan.id, currency, amountMinor, priceIdEnv };
}
