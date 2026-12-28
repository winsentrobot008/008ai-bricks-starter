/**
 * Settlement currency contract.
 *
 * Only USD, EUR and SEK are supported. The site language is a presentation
 * choice and must never mutate the checkout currency.
 */

export const SUPPORTED_CURRENCIES = ["USD", "EUR", "SEK"] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = "USD";

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/** Formats an integer minor-unit amount (cents / öre) for display. */
export function formatMoney(amountMinor: number, currency: Currency): string {
  if (!Number.isInteger(amountMinor)) throw new Error("INVALID_AMOUNT");
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}
