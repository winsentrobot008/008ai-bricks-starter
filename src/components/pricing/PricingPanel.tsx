"use client";

import Link from "next/link";
import { useState } from "react";
import { useLang } from "@/i18n/LanguageProvider";
import {
  DEFAULT_CURRENCY,
  formatMoney,
  isCurrency,
  SUPPORTED_CURRENCIES,
  type Currency,
} from "@/lib/payments/currencies";
import { listPlans, resolvePlanPrice } from "@/lib/payments/pricing";

type Pending = "stripe" | "paypal" | null;

/**
 * Pricing example. The selected settlement currency is local state persisted
 * under its own storage key; the language switch in the header never writes it,
 * which keeps language choice and billing currency isolated.
 */
export default function PricingPanel() {
  const { t } = useLang();
  const [currency, setCurrency] = useState<Currency>(DEFAULT_CURRENCY);
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState<string | null>(null);
  const plans = listPlans();

  const chooseCurrency = (next: Currency) => {
    if (!isCurrency(next)) return;
    setCurrency(next);
    setMessage(null);
    try {
      window.localStorage.setItem("checkout_currency", next);
    } catch {
      /* storage is optional; the in-memory selection still works */
    }
  };

  const startCheckout = async (provider: "stripe" | "paypal", planId: string) => {
    setPending(provider);
    setMessage(null);
    try {
      const endpoint =
        provider === "stripe"
          ? "/api/payments/stripe/checkout"
          : "/api/payments/paypal/orders";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, currency }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        url?: string;
        approveUrl?: string;
        error?: string;
      };
      const nextUrl = provider === "stripe" ? payload.url : payload.approveUrl;
      if (!response.ok || !nextUrl) {
        setMessage(
          payload.error === "PAYMENTS_NOT_CONFIGURED"
            ? t("pricing.notConfigured")
            : t("pricing.error")
        );
        return;
      }
      window.location.assign(nextUrl);
    } catch {
      setMessage(t("pricing.error"));
    } finally {
      setPending(null);
    }
  };

  return (
    <section aria-labelledby="pricing-panel-title">
      <h2 id="pricing-panel-title" className="text-lg font-extrabold text-ink">
        {t("billing.checkoutTitle")}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{t("billing.checkoutNote")}</p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-ink-faint">
          {t("pricing.currencyLabel")}
        </span>
        <div className="inline-flex rounded-full border border-pink-200/70 bg-white/70 p-1">
          {SUPPORTED_CURRENCIES.map((code) => {
            const active = code === currency;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => chooseCurrency(code)}
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                  active ? "bg-pink-500 text-white" : "text-ink-soft hover:text-pink-600"
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-xs font-semibold text-ink-soft">
        {t("pricing.currencyNotice", { currency })}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {plans.map((plan) => {
          const price = resolvePlanPrice(plan.id, currency);
          return (
            <article key={plan.id} className="glass-panel rounded-3xl p-6">
              <h3 className="text-xl font-black text-ink">
                {t(`pricing.${plan.labelKey}Name`)}
              </h3>
              <p className="mt-2 text-sm text-ink-soft">{t(`pricing.${plan.labelKey}Desc`)}</p>
              <p className="mt-5 text-3xl font-black tracking-tight text-pink-600">
                {formatMoney(price.amountMinor, price.currency)}
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => startCheckout("stripe", plan.id)}
                  className="rounded-full bg-pink-500 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pending === "stripe" ? t("pricing.working") : t("pricing.payStripe")}
                </button>
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => startCheckout("paypal", plan.id)}
                  className="rounded-full border border-pink-200 bg-white/70 px-4 py-2.5 text-sm font-extrabold text-ink transition hover:border-pink-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pending === "paypal" ? t("pricing.working") : t("pricing.payPaypal")}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="mt-4 rounded-2xl border border-pink-200 bg-white/70 p-4 text-sm text-ink-soft">
          {message}
        </p>
      ) : null}
    </section>
  );
}
