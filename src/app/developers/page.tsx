"use client";

import Link from "next/link";
import StandaloneShell from "@/components/shell/StandaloneShell";
import { useLang } from "@/i18n/LanguageProvider";

export default function DevelopersPage() {
  const { t } = useLang();
  return (
    <StandaloneShell>
      <p className="mt-8 text-xs font-extrabold uppercase tracking-[0.18em] text-pink-600">
        {t("developers.eyebrow")}
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">
        {t("developers.title")}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("developers.body")}</p>
      <label className="mt-6 block text-xs font-bold uppercase tracking-[0.16em] text-ink-faint">
        {t("developers.keyLabel")}
        <input
          readOnly
          className="mt-2 w-full rounded-2xl border border-pink-200/70 bg-white/70 px-4 py-3 text-sm font-semibold text-ink"
          value={t("developers.keyPlaceholder")}
        />
      </label>
      <Link
        href="/"
        className="mt-8 inline-flex rounded-full bg-pink-500 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-pink-600"
      >
        {t("common.backHome")}
      </Link>
    </StandaloneShell>
  );
}
