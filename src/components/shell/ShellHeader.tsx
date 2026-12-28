"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import LanguageSwitcher from "@/components/shell/LanguageSwitcher";
import { useLang } from "@/i18n/LanguageProvider";

export type ShellHeaderVariant = "home" | "platform" | "content";

export interface ShellNavLink {
  href: string;
  label: string;
  /** Keep plain anchors for static files. */
  external?: boolean;
}

export interface ShellHeaderProps {
  variant?: ShellHeaderVariant;
  links: ShellNavLink[];
  navLabel: string;
  brandSub?: string;
  stickyOnMobile?: boolean;
  mobileNavId?: string;
  openMenuLabel?: string;
  closeMenuLabel?: string;
  /** Optional host slot, e.g. an account entry mounted by the adopting app. */
  accountSlot?: ReactNode;
}

const MOBILE_LINK =
  "rounded-xl px-3 py-3 text-sm font-bold text-ink-soft transition hover:bg-white/60 hover:text-pink-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600";

function ShellAnchor({
  link,
  className,
  onClick,
}: {
  link: ShellNavLink;
  className: string;
  onClick?: () => void;
}) {
  if (link.external) {
    return (
      <a href={link.href} className={className} onClick={onClick}>
        {link.label}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className} onClick={onClick}>
      {link.label}
    </Link>
  );
}

/**
 * Shared shell header. One component owns the brand, navigation, language
 * switch and mobile menu; every variant includes LanguageSwitcher so no page
 * can silently drop the language control.
 */
export default function ShellHeader({
  variant = "platform",
  links,
  navLabel,
  brandSub,
  stickyOnMobile = true,
  mobileNavId = "mobile-nav",
  openMenuLabel,
  closeMenuLabel,
  accountSlot,
}: ShellHeaderProps) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const openLabel = openMenuLabel ?? t("common.openMenu");
  const closeLabel = closeMenuLabel ?? t("common.closeMenu");

  if (variant === "content") {
    return (
      <header className="border-b border-white/50 bg-white/35 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-ink">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-rose-500 text-[10px] font-black text-white">
              8
            </span>
            008AI
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <nav aria-label={navLabel} className="flex flex-wrap items-center gap-4 text-xs font-bold text-ink-soft">
              {links.map((link) => (
                <ShellAnchor key={link.href} link={link} className="transition hover:text-pink-600" />
              ))}
            </nav>
            <LanguageSwitcher compact />
          </div>
        </div>
      </header>
    );
  }

  if (variant === "home") {
    return (
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#120c14]/85 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="008AI">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-sm font-black text-white shadow-md shadow-pink-300/50">
              8
            </span>
            <span className="text-sm font-bold tracking-tight">008AI</span>
            {brandSub ? (
              <span className="hidden text-xs font-bold uppercase tracking-[0.18em] text-slate-400 sm:inline">
                {brandSub}
              </span>
            ) : null}
          </Link>
          <nav aria-label={navLabel} className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <ShellAnchor
                key={link.href}
                link={link}
                className="rounded-full px-3.5 py-2 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-pink-200"
              />
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant="dark" compact />
            {accountSlot}
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white md:hidden"
              aria-expanded={open}
              aria-controls={mobileNavId}
              aria-label={open ? closeLabel : openLabel}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {open ? (
          <div id={mobileNavId} className="border-t border-white/10 bg-[#120c14]/95 md:hidden">
            <nav aria-label={navLabel} className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-3 sm:px-8">
              {links.map((link) => (
                <ShellAnchor
                  key={link.href}
                  link={link}
                  className="rounded-xl px-3 py-3 text-sm font-bold text-slate-200 transition hover:bg-white/10"
                  onClick={close}
                />
              ))}
            </nav>
          </div>
        ) : null}
      </header>
    );
  }

  return (
    <header
      className={
        (stickyOnMobile ? "sticky top-0 z-40" : "relative z-40 md:sticky md:top-0") +
        " border-b border-white/50 bg-white/20 backdrop-blur-2xl"
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-sm font-black text-white shadow-md shadow-pink-300/50">
            8
          </span>
          <span className="text-sm font-bold tracking-tight text-ink">008AI</span>
          {brandSub ? (
            <span className="hidden text-xs font-bold uppercase tracking-[0.18em] text-ink-faint sm:inline">
              {brandSub}
            </span>
          ) : null}
        </Link>

        <nav aria-label={navLabel} className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <ShellAnchor
              key={link.href}
              link={link}
              className="rounded-full px-3.5 py-2 text-sm font-bold text-ink-soft transition hover:bg-white/50 hover:text-pink-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
            />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={open ? closeLabel : openLabel}
            aria-expanded={open}
            aria-controls={mobileNavId}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/60 text-ink transition hover:text-pink-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600 md:hidden"
          >
            {open ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <LanguageSwitcher compact />
          {accountSlot}
        </div>
      </div>
      {open ? (
        <div id={mobileNavId} className="border-t border-white/50 bg-white/90 backdrop-blur-2xl md:hidden">
          <nav
            aria-label={navLabel}
            className="mx-auto flex max-w-7xl flex-col gap-0.5 px-5 py-3 sm:px-8"
          >
            {links.map((link) => (
              <ShellAnchor key={link.href} link={link} onClick={close} className={MOBILE_LINK} />
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
