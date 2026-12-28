"use client";

import Link from "next/link";
import StandaloneShell from "@/components/shell/StandaloneShell";
import { useLang } from "@/i18n/LanguageProvider";

export default function NotFound() {
  const { t } = useLang();
  return (
    <StandaloneShell badge={t("errors.notFoundBadge")}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {t("errors.notFoundEyebrow")}
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">
        {t("errors.notFoundTitle")}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("errors.notFoundBody")}</p>
      <div className="mt-8">
        <Link
          href="/"
          className="inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-deep"
        >
          {t("common.backHome")}
        </Link>
      </div>
    </StandaloneShell>
  );
}
