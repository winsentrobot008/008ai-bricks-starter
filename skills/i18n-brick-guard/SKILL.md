---
name: i18n-brick-guard
description: Guardrails for internationalized web UI work in brick-based apps. Use when adding or reviewing pages, headers, shells, language switchers, locale dictionaries, pricing or checkout UI, or when checking for hardcoded copy and system language detection. Enforces brick reuse, dictionary-only copy, fixed language resolution order, currency isolation and the three launch gates.
---

# i18n Brick Guard

Apply these rules before writing or reviewing any UI, language or checkout change.

## 1. Reuse shared bricks, never duplicate

- Use the shared `ShellHeader`, `StandaloneShell`, `LanguageProvider` and `LanguageSwitcher` bricks. Do not copy a header, shell or language control into a page or sub-app.
- Every page route must mount a shared shell that includes `LanguageSwitcher`, including secondary pages, utility pages and error boundaries.
- Register every new brick in `src/config/bricks/bricks.json` **and** `src/config/plugins/plugin-index.json` with matching id, mounts and switch default.
- Shell bricks use `ui.layer: "shell"`, `enabled: true`, `switch.default: true`. Ordinary non-core bricks stay default-off until reviewed.
- Generate new bricks or sub-app shells with `node tools/scaffold-brick.mjs` instead of hand-editing all registry and dictionary files.

## 2. Dictionary-only copy, no hardcoding

- Put every user-visible string in `src/i18n/locales/en.json` and every other locale file. `en.json` defines the key shape; all locales must match it.
- Render copy only through `t("namespace.key")` or `t("namespace.key", { var })`. Never hardcode Chinese or English UI copy in components or pages.
- Server-side metadata must also come from dictionaries; never embed CJK strings in `layout.tsx`, `page.tsx` or `generateMetadata`.
- Keep placeholder names identical across locales (`{currency}` in both files). Use single braces; double braces fail validation.
- Add new namespaces to the i18n checker when introducing them.

## 3. Fixed language resolution order

Resolve the locale in this exact order:

1. explicit choice `app_lang` in localStorage
2. legacy key fallback (read only, never written)
3. `NEXT_LOCALE` cookie mirror
4. system language from `navigator.languages` (first supported tag)
5. default `en`

Additional rules:

- SSR and the first client render emit `en`; apply the stored/detected locale in an effect to avoid hydration mismatch.
- While no explicit choice is stored, listen to `window` `languagechange` and update live. Stop overriding once the visitor picks a language.
- Persist an explicit choice to both `app_lang` and the `NEXT_LOCALE` cookie.
- Update `<html lang>` with the resolved locale.
- Server metadata reads the `NEXT_LOCALE` cookie first, then parses `Accept-Language` with q-value ordering.

## 4. Currency isolation

- Language selection never changes the settlement currency. Keep currency state and its storage key separate from `app_lang` and `NEXT_LOCALE`.
- Accept only `USD`, `EUR` and `SEK`. Reject anything else on the server as well as the client.
- Validate plan ids and currency server-side; never trust client-supplied amounts.
- Supported payment providers are Stripe and PayPal. Keep integrations as placeholder-driven templates with no live identifiers or merchant-specific routes.

## 5. Secrets and paths

- Never read, copy, print or commit `.env`, `.env.local`, keys, webhook secrets, tokens, cookies, customer data, orders or audit logs.
- Use placeholders in `.env.example` and documentation. Never print secret values, prefixes, suffixes or lengths.
- Use relative paths or environment variables; do not hardcode machine-specific absolute paths.

## 6. Three launch gates

Do not claim completion or ship a new sub-app until all pass:

1. **Brick mounting** — shell bricks registered, every page mounts `LanguageSwitcher`, `npm run check:contracts` passes.
2. **i18n** — `npm run check:i18n` reports zero errors.
3. **Build and safety** — `npm run check:secrets` reports zero hits, `npm run typecheck` and `npm run build` pass.

## 7. Review workflow

1. Search the registries and existing modules for a reusable brick before creating files.
2. Make the smallest change that satisfies the request; do not rewrite unrelated business logic.
3. Update every locale and both registries together.
4. Run the three gates and paste the actual command output in the handoff.
5. State anything not verified, and never fabricate or silently skip a gate.

See `references/review-checklist.md` for a compact checklist.
