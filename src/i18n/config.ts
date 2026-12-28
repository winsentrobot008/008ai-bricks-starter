/**
 * i18n config - locale registry and the persistence contract shared by every
 * surface of the starter.
 *
 * English is the default: SSR and the first client render both emit English,
 * and the stored / system-detected locale is applied in an effect inside
 * LanguageProvider. Resolving during render would desync the client tree from
 * the server HTML.
 */

export const LANGUAGES = [
  { id: "en", label: "EN", speech: "en-US" },
  { id: "zh", label: "\u4e2d\u6587", speech: "zh-CN" },
  { id: "zh-HK", label: "\u7e41\u9ad4\u4e2d\u6587", speech: "zh-HK" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["id"];

export const DEFAULT_LANG: Lang = "en";

/** Explicit choice written by the switcher and read on every sub-app boot. */
export const LANG_STORAGE_KEY = "app_lang";

/** Legacy storage key kept as a migration fallback, never written again. */
export const LANG_LEGACY_STORAGE_KEY = "legacy_app_lang";

/** Cookie mirror so the choice survives a cleared localStorage and is visible server-side. */
export const LANG_COOKIE_KEY = "NEXT_LOCALE";
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Traditional Chinese tags: zh-Hant*, zh-HK, zh-MO, zh-TW map to zh-HK. */
function isTraditionalZh(value: string): boolean {
  return /^zh-(hant|hk|mo|tw)(-|$)/.test(value);
}

/** Maps a BCP-47 tag to a supported locale; any other tag maps to English. */
export function resolveLang(raw: string | null | undefined): Lang {
  const value = String(raw || "").trim().toLowerCase();
  if (!value) return DEFAULT_LANG;
  if (isTraditionalZh(value)) return "zh-HK";
  if (value.startsWith("zh")) return "zh";
  if (value.startsWith("en")) return "en";
  return DEFAULT_LANG;
}

function readStoredLang(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readCookieLang(): string | null {
  try {
    const prefix = `${LANG_COOKIE_KEY}=`;
    const hit = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix));
    return hit ? decodeURIComponent(hit.slice(prefix.length)) : null;
  } catch {
    return null;
  }
}

/** True once the visitor picked a language; system changes stop overriding it. */
export function hasStoredLang(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    readStoredLang(LANG_STORAGE_KEY) ||
      readStoredLang(LANG_LEGACY_STORAGE_KEY) ||
      readCookieLang()
  );
}

/**
 * Picks the first supported locale from a list of BCP-47 tags, or null when
 * none matches. Used for navigator.languages and Accept-Language.
 */
export function resolveLangFromList(langs: readonly string[]): Lang | null {
  for (const raw of langs) {
    const value = String(raw || "").trim().toLowerCase();
    if (!value) continue;
    if (isTraditionalZh(value)) return "zh-HK";
    if (value.startsWith("zh")) return "zh";
    if (value.startsWith("en")) return "en";
  }
  return null;
}

function systemLanguageList(): string[] {
  if (typeof navigator === "undefined") return [];
  const listed = Array.isArray(navigator.languages)
    ? navigator.languages.filter((value): value is string => typeof value === "string" && value.length > 0)
    : [];
  if (listed.length > 0) return listed;
  return navigator.language ? [navigator.language] : [];
}

/**
 * Resolution order: explicit choice -> legacy choice -> cookie mirror ->
 * system language (navigator.languages order) -> English.
 */
export function detectLang(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  const stored = readStoredLang(LANG_STORAGE_KEY);
  if (stored) return resolveLang(stored);
  const legacy = readStoredLang(LANG_LEGACY_STORAGE_KEY);
  if (legacy) return resolveLang(legacy);
  const cookie = readCookieLang();
  if (cookie) return resolveLang(cookie);
  return resolveLangFromList(systemLanguageList()) ?? DEFAULT_LANG;
}

/** Persist to localStorage (sub-apps) and the NEXT_LOCALE cookie (server hint). */
export function persistLang(lang: Lang): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* private mode: the cookie below is the remaining fallback */
  }
  try {
    document.cookie = `${LANG_COOKIE_KEY}=${lang}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/** BCP-47 tag applied to <html lang> so screen readers and fonts follow the choice. */
export function htmlLang(lang: Lang): string {
  if (lang === "zh-HK") return "zh-HK";
  return lang === "zh" ? "zh-CN" : "en";
}

/**
 * Server-side locale hint from the Accept-Language header, used by
 * generateMetadata so page titles follow the system language too. Entries are
 * ordered by q-value (ties keep header order); unsupported tags are skipped.
 */
export function pickAcceptLanguageLang(acceptLanguage: string | null | undefined): Lang {
  const entries = String(acceptLanguage || "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const weight = qParam ? Number(qParam.slice(2)) : 1;
      return { tag: tag.trim(), weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((entry) => entry.tag && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return resolveLangFromList(entries.map((entry) => entry.tag)) ?? DEFAULT_LANG;
}
