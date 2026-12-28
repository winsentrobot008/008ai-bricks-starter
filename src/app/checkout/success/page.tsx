"use client";

import Link from "next/link";
import StandaloneShell from "@/components/shell/StandaloneShell";
import { useLang } from "@/i18n/LanguageProvider";

export default function CheckoutSuccessPage() {
  const { t } = useLang();
  return (
    <StandaloneShell badge={t("checkout.badge")}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {t("checkout.successEyebrow")}
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">
        {t("checkout.successTitle")}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("checkout.successBody")}</p>
      <p className="mt-4 text-xs leading-relaxed text-ink-faint">{t("checkout.note")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/pricing"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-deep"
        >
          {t("checkout.backToPricing")}
        </Link>
        <Link
          href="/"
          className="rounded-full border border-ink/10 px-5 py-2.5 text-sm font-bold text-ink transition hover:border-ink/30"
        >
          {t("common.backHome")}
        </Link>
      </div>
    </StandaloneShell>
  );
}
