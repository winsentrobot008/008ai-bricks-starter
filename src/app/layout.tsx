import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import ConsentBanner from "@/components/compliance/ConsentBanner";
import {
  LANG_COOKIE_KEY,
  pickAcceptLanguageLang,
  resolveLang,
} from "@/i18n/config";
import { DICTIONARIES } from "@/i18n/dictionaries";
import "./globals.css";

/**
 * Server metadata follows the system language: the explicit NEXT_LOCALE cookie
 * wins, otherwise Accept-Language is parsed with q-value ordering.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const cookieLang = cookieStore.get(LANG_COOKIE_KEY)?.value;
  const lang = cookieLang
    ? resolveLang(cookieLang)
    : pickAcceptLanguageLang(headerStore.get("accept-language"));
  const dict = DICTIONARIES[lang];
  return {
    title: dict.meta.title,
    description: dict.meta.description,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans text-ink antialiased">
        {/* One language state for every page. SSR and the first client render
            both emit English; LanguageProvider applies the stored or detected
            locale in an effect to keep hydration byte-identical. */}
        <LanguageProvider>
          {children}
          <ConsentBanner />
        </LanguageProvider>
      </body>
    </html>
  );
}
