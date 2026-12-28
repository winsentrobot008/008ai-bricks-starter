"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/i18n/LanguageProvider";

const CONSENT_STORAGE_KEY = "consent_choice";

export default function ConsentBanner() {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (stored !== "accepted" && stored !== "declined") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function choose(value: "accepted" | "declined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, value);
    } catch {
      // Storage can be unavailable in private modes; hide the banner anyway.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label={t("consent.regionLabel")}
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-4 sm:px-6 sm:pb-6"
    >
      <div className="glass-panel mx-auto flex max-w-3xl flex-col gap-4 rounded-3xl p-5 shadow-xl sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-base font-extrabold text-ink">{t("consent.title")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t("consent.body")}</p>
          <Link
            href="/privacy"
            className="mt-2 inline-block text-xs font-bold text-brand underline-offset-2 hover:underline"
          >
            {t("consent.privacyLink")}
          </Link>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("declined")}
            className="rounded-full border border-ink/10 px-4 py-2 text-sm font-bold text-ink transition hover:border-ink/30"
          >
            {t("consent.decline")}
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-deep"
          >
            {t("consent.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
