"use client";

import ShellHeader, { type ShellNavLink } from "@/components/shell/ShellHeader";
import { useLang } from "@/i18n/LanguageProvider";

export default function HomePage() {
  const { t } = useLang();
  const links: ShellNavLink[] = [
    { href: "/", label: t("menu.home") },
    { href: "/pricing", label: t("menu.pricing") },
    { href: "/developers", label: t("menu.developers") },
  ];

  const cards = [
    { title: t("home.cardShellTitle"), body: t("home.cardShellBody") },
    { title: t("home.cardLanguageTitle"), body: t("home.cardLanguageBody") },
    { title: t("home.cardCurrencyTitle"), body: t("home.cardCurrencyBody") },
  ];

  return (
    <div className="crystal-page">
      <ShellHeader variant="home" links={links} navLabel={t("common.primaryNav")} brandSub={t("common.brandTag")} />
      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-pink-600">
          {t("home.eyebrow")}
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight text-ink sm:text-5xl">
          {t("home.title")}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft">{t("home.body")}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <article key={card.title} className="glass-card rounded-3xl p-6">
              <h2 className="text-lg font-extrabold text-ink">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{card.body}</p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
