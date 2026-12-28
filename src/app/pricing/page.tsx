"use client";

import ShellHeader, { type ShellNavLink } from "@/components/shell/ShellHeader";
import PricingPanel from "@/components/pricing/PricingPanel";
import { useLang } from "@/i18n/LanguageProvider";

export default function PricingPage() {
  const { t } = useLang();
  const links: ShellNavLink[] = [
    { href: "/", label: t("menu.home") },
    { href: "/pricing", label: t("menu.pricing") },
    { href: "/developers", label: t("menu.developers") },
  ];

  return (
    <div className="crystal-page">
      <ShellHeader variant="platform" links={links} navLabel={t("common.primaryNav")} brandSub={t("common.brandTag")} />
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-pink-600">
          {t("pricing.eyebrow")}
        </p>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-ink sm:text-4xl">
          {t("pricing.title")}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">{t("pricing.body")}</p>
        <div className="mt-8">
          <PricingPanel />
        </div>
      </main>
    </div>
  );
}
