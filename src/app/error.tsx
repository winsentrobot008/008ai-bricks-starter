"use client";

import Link from "next/link";
import StandaloneShell from "@/components/shell/StandaloneShell";
import { useLang } from "@/i18n/LanguageProvider";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLang();
  return (
    <StandaloneShell badge={t("errors.errorBadge")}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {t("errors.errorEyebrow")}
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">
        {t("errors.errorTitle")}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("errors.errorBody")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-deep"
        >
          {t("errors.retry")}
        </button>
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
