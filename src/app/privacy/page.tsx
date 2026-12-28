"use client";

import Link from "next/link";
import StandaloneShell from "@/components/shell/StandaloneShell";
import { useLang } from "@/i18n/LanguageProvider";

const SECTIONS = [
  ["privacy.dataTitle", "privacy.dataBody"],
  ["privacy.consentTitle", "privacy.consentBody"],
  ["privacy.paymentsTitle", "privacy.paymentsBody"],
  ["privacy.retentionTitle", "privacy.retentionBody"],
  ["privacy.rightsTitle", "privacy.rightsBody"],
  ["privacy.contactTitle", "privacy.contactBody"],
] as const;

export default function PrivacyPage() {
  const { t } = useLang();
  return (
    <StandaloneShell badge={t("privacy.badge")}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {t("privacy.eyebrow")}
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">{t("privacy.title")}</h1>
      <p className="mt-2 text-xs text-ink-faint">{t("privacy.updated")}</p>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("privacy.intro")}</p>
      <div className="mt-8 space-y-6">
        {SECTIONS.map(([titleKey, bodyKey]) => (
          <section key={titleKey}>
            <h2 className="text-lg font-extrabold text-ink">{t(titleKey)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t(bodyKey)}</p>
          </section>
        ))}
      </div>
      <div className="mt-8">
        <Link
          href="/"
          className="text-sm font-bold text-brand transition hover:text-brand-deep"
        >
          {t("common.backHome")}
        </Link>
      </div>
    </StandaloneShell>
  );
}
