"use client";

/**
 * Shared shell language switcher - the one language control for every page.
 * It reads and writes the shared language state; `variant` changes only the
 * palette and `compact` selects the smaller rail used by sub-app headers.
 *
 * Keyboard contract: the trigger is an ordinary button; ArrowDown/ArrowUp opens
 * the menu and moves into it, Enter/Space enters on open, arrow keys plus
 * Home/End move between options, Escape closes and restores trigger focus, and
 * Tab leaves the menu (closing it first so focus never stays in hidden content).
 */

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { LANGUAGES, type Lang } from "@/i18n/config";
import { useLang } from "@/i18n/LanguageProvider";

export type LanguageSwitcherVariant = "light" | "dark";

const STYLES: Record<LanguageSwitcherVariant, { trigger: string; panel: string; active: string; idle: string }> = {
  light: {
    trigger:
      "border-pink-200/70 bg-white/70 text-slate-700 backdrop-blur hover:border-pink-400 hover:bg-pink-50",
    panel: "border-pink-200/60 bg-white/95 text-slate-800 shadow-xl shadow-pink-100/60",
    active: "bg-pink-50 text-pink-600",
    idle: "text-slate-700 hover:bg-pink-50 hover:text-pink-600",
  },
  dark: {
    trigger:
      "border-white/10 bg-white/5 text-slate-300 backdrop-blur hover:border-amber-400/60 hover:text-amber-300",
    panel: "border-white/10 bg-[#111420]/95 text-slate-200 shadow-xl shadow-black/40",
    active: "bg-white/10 text-amber-300",
    idle: "text-slate-300 hover:bg-white/5 hover:text-amber-300",
  },
};

export default function LanguageSwitcher({
  variant = "light",
  compact = false,
  className = "",
}: {
  variant?: LanguageSwitcherVariant;
  compact?: boolean;
  className?: string;
}) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const enterOnOpen = useRef(false);
  const triggerId = useId();
  const menuId = useId();
  const styles = STYLES[variant];
  const size = compact ? "h-9 gap-1 px-2.5 text-xs" : "h-11 gap-1.5 px-3 text-sm";
  const iconSize = compact ? "h-3.5 w-3.5" : "h-4 w-4";

  const options = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('button[role="menuitemradio"]') ?? []);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  useEffect(() => {
    if (!open || !enterOnOpen.current) return;
    enterOnOpen.current = false;
    const items = options();
    const selected = items.find((item) => item.getAttribute("aria-checked") === "true");
    (selected ?? items[0])?.focus({ preventScroll: true });
  }, [open]);

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  };

  const select = (next: Lang) => {
    setLang(next);
    close(true);
  };

  const onTriggerClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (open) {
      close(false);
      return;
    }
    enterOnOpen.current = event.detail === 0;
    setOpen(true);
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      enterOnOpen.current = true;
      if (open) {
        const items = options();
        (event.key === "ArrowDown" ? items[0] : items[items.length - 1])?.focus({ preventScroll: true });
      } else {
        setOpen(true);
      }
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close(true);
    }
  };

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      close(true);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = options();
    if (items.length === 0) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    let next = 0;
    if (event.key === "End") next = items.length - 1;
    else if (event.key === "Home") next = 0;
    else if (current < 0) next = event.key === "ArrowDown" ? 0 : items.length - 1;
    else next = (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus({ preventScroll: true });
  };

  const current = LANGUAGES.find((item) => item.id === lang) ?? LANGUAGES[0];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label={`${current.label} · ${t("common.switchLanguage")}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
        className={`flex items-center rounded-full border font-extrabold transition ${size} ${styles.trigger}`}
      >
        <Languages className={iconSize} aria-hidden="true" />
        {current.label}
        <ChevronDown
          className={`${iconSize} transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={onMenuKeyDown}
          className={`absolute right-0 top-12 z-50 w-40 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl ${styles.panel}`}
        >
          <div role="group" aria-label={t("common.language")}>
            {LANGUAGES.map((option) => {
              const selected = option.id === lang;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => select(option.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    selected ? styles.active : styles.idle
                  }`}
                >
                  {option.label}
                  {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
