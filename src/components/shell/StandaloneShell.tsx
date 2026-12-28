"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import LanguageSwitcher from "@/components/shell/LanguageSwitcher";
import { useLang } from "@/i18n/LanguageProvider";

/**
 * Focused utility shell for key claiming and global app states. It keeps the
 * shared brand/panel treatment without mounting the full site header or nav,
 * and still mounts the shared language switcher.
 */
export default function StandaloneShell({
  children,
  badge,
}: {
  children: ReactNode;
  badge?: string;
}) {
  const { t } = useLang();
  return (
    <main
      data-shell-variant="standalone"
      className="crystal-page px-5 py-12 text-ink sm:px-8 sm:py-20"
    >
      <section className="glass-panel mx-auto max-w-2xl rounded-[2rem] p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-lg font-black tracking-tight">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white shadow-md shadow-pink-300/50">
              8
            </span>
            008<span className="text-pink-500">AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-faint">
              {badge ?? t("common.developerBadge")}
            </span>
            <LanguageSwitcher compact />
          </div>
        </div>
        {children}
      </section>
    </main>
  );
}
