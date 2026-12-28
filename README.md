# 008AI Bricks Starter

English | [繁體中文](README.zh-HK.md)

Open-source website foundation and plug-and-play brick system: shared shell components, a system-following language switcher (English / Simplified Chinese / Traditional Chinese for Hong Kong), dictionary-driven copy with a static i18n gate, brick mount contracts, payment integration templates with success/cancel pages, compliance page templates, a reusable Agent Skill and a scaffold CLI.

## Quick start (3 steps)

```bash
# 1. Clone the repository
git clone https://github.com/winsentrobot008/008ai-bricks-starter.git
cd 008ai-bricks-starter

# 2. Copy the placeholder environment template (edit only if you test payments)
cp .env.example .env.local

# 3. Install dependencies and start the dev server
npm install
npm run dev
```

Open http://localhost:3000. Every page header has the language switcher; with no stored choice the page follows your browser language (`zh-HK`, `zh-MO`, `zh-Hant`, `zh-TW` resolve to Traditional Chinese) and reacts to `languagechange`.

## What is inside

| Area | Path | Notes |
| --- | --- | --- |
| Shared shell | `src/components/shell/` | `ShellHeader`, `StandaloneShell`, `LanguageSwitcher` (stable shared layer) |
| Language module | `src/i18n/` | `config.ts` resolver, `LanguageProvider`, `dictionaries.ts`, `locales/en.json`, `locales/zh.json`, `locales/zh-HK.json` |
| Payment templates | `src/lib/payments/`, `src/config/payments/`, `src/app/api/payments/` | Stripe Checkout, PayPal Orders, webhook verification, USD/EUR/SEK pricing config |
| Checkout result pages | `src/app/checkout/success/`, `src/app/checkout/cancel/` | Success and cancel callback templates, UI language decoupled from currency |
| Compliance pages | `src/app/privacy/`, `src/components/compliance/` | GDPR-friendly privacy policy template and consent banner |
| Error pages | `src/app/not-found.tsx`, `src/app/error.tsx` | Shared 404 and generic error pages |
| Pricing and developer pages | `src/app/pricing/`, `src/app/developers/` | Isolated settlement currency and standalone utility shell |
| Auth and API skeleton | `src/lib/auth/guard.ts`, `src/lib/api/errors.ts`, `src/app/api/account/me/` | Placeholder session/role guard and unified `apiOk` / `apiError` helpers |
| i18n gate | `scripts/check-i18n-integrity.mjs` | Hardcoded-CJK, dictionary parity, placeholder and critical-key checks |
| Brick contracts | `src/config/bricks/`, `src/config/plugins/` | `bricks.json`, `brick.schema.json`, `plugin-index.json` |
| Skill | `skills/i18n-brick-guard/` | Reusable Agent Skill for brick reuse, anti-hardcoding and language detection |
| Tools | `tools/scaffold-brick.mjs` | Generate a new brick or sub-app shell with dictionary and registry entries |

All credentials and merchant data are placeholders. No real keys, Price IDs, customer data, orders or private routes are included.

## Plug in a brick (enable)

1. Generate a new brick or sub-app with the scaffold CLI:

```bash
# preview only
node tools/scaffold-brick.mjs --kind brick --id promo-banner --dry-run

# generate a page-level sub-app (route, shared shell and language-switcher mount included)
node tools/scaffold-brick.mjs --kind app --id report-studio --route=report-studio
```

2. The CLI creates `src/modules/<id>/index.tsx` (plus `src/app/<route>/page.tsx` for `--kind app`), adds dictionary keys to all locales, and registers the brick as default-off in `src/config/bricks/bricks.json` and `src/config/plugins/plugin-index.json`.
3. Review it, then turn it on by setting `enabled: true` and `switch.default: true` in `bricks.json` plus `defaultEnabled: true` in `plugin-index.json`, or set the matching `BRICK_<ID>_ENABLED=true` switch in `.env.local`.

Template bricks registered in this starter stay default-off: `checkout-result`, `privacy-policy`, `consent-banner`, `error-pages`, `auth-guard`, `api-errors`. Shell bricks (`site-header`, `language-switcher`, `standalone-shell`) are the only default-on exception.

## Unplug a brick (disable or remove)

- **Disable temporarily**: set its switch to `false` (or remove the env override and keep the default-off entry).
- **Remove completely**: delete its module folder or route files, remove the entry from both registries, remove the route from the `language-switcher` and `standalone-shell` mounts if it was a page, delete its dictionary keys from every locale, and remove any imports or links pointing to it.
- **Never edit `src/components/shell/`** for a feature module. Shell bricks are the shared base; keep them stable.
- For the consent banner, also remove `<ConsentBanner />` from `src/app/layout.tsx` and its `consent.*` locale keys.

## Quality gates

Run before every commit or PR:

```bash
node scripts/scan-secrets.mjs    # secret patterns and absolute paths, must report 0 hits
npm run check:i18n               # dictionary parity, placeholders and no hardcoded CJK UI copy
npm run check:contracts          # brick/plugin registry parity and language-switcher mounts
npm run typecheck
npm run build
```

## Language resolution contract

`src/i18n/config.ts` resolves the locale in this fixed order:

1. explicit choice stored in `localStorage` under `app_lang`
2. legacy key `legacy_app_lang` (migration fallback, never written)
3. `NEXT_LOCALE` cookie mirror
4. system language from `navigator.languages` (first supported tag)
5. default `en`

SSR and the first client render always emit English; `LanguageProvider` applies the stored or detected locale in an effect, which prevents hydration mismatch. While no explicit choice exists, a `languagechange` listener keeps the page in sync with the system language. All user-visible copy lives in `src/i18n/locales/*.json`; add keys to `en.json` first, mirror them in `zh.json` and `zh-HK.json`, and use dot-path keys through `t()`.

## Currency isolation

Settlement currency is independent from site language. The pricing example stores currency under its own `checkout_currency` key; changing language never touches it. Only `USD`, `EUR` and `SEK` are accepted, validated on both the client and the server routes.

## Payment and compliance templates

- `src/lib/payments/stripe.ts` — Stripe-hosted Checkout Session for one plan in USD/EUR/SEK, using currency-specific Price ID env vars or inline `price_data` from `src/config/payments/pricing.json`.
- `src/lib/payments/paypal.ts` — PayPal Orders v2 create/capture helpers.
- `src/lib/payments/webhooks.ts` — Stripe raw-body signature verification and PayPal `verify-webhook-signature` verification.
- `src/app/api/payments/` — example route handlers for Stripe checkout, Stripe webhook, PayPal orders and PayPal webhook. Checkout routes redirect to `/checkout/success` and `/checkout/cancel`.
- `src/app/privacy/page.tsx` — GDPR-friendly placeholder privacy policy; replace every placeholder with reviewed copy before launch.
- `src/components/compliance/ConsentBanner.tsx` — consent banner mounted once in the root layout; essential storage only, optional storage stays off until accepted. Choice is stored under `consent_choice`.
- `src/app/not-found.tsx`, `src/app/error.tsx` — shared 404 and generic error pages with no technical details exposed.
- `src/lib/auth/guard.ts`, `src/lib/api/errors.ts`, `src/app/api/account/me/route.ts` — placeholder demo guard (`x-demo-user` / `x-demo-roles` headers) and uniform `{ ok, data }` / `{ ok, error }` responses. Replace with real server-side auth before production.

Configure credentials in `.env.local` (see `.env.example`). Without them, checkout routes return `503 PAYMENTS_NOT_CONFIGURED` and the pricing page shows a friendly notice. Always verify webhooks against the raw request body and persist an idempotency key before granting entitlements.

## Brick contracts

Bricks are declared in `src/config/bricks/bricks.json` (validated by `brick.schema.json`) and mirrored in `src/config/plugins/plugin-index.json`. `npm run check:contracts` enforces unique ids, valid tiers, statuses and switches, default-on shell bricks, default-off optional bricks, registry parity (id, mounts, switch defaults), and that every page route mounts `language-switcher`. See `src/config/bricks/README.md` for full rules.

## Agent Skill and integration

Copy `skills/i18n-brick-guard/` into your agent's skills directory, and read `docs/INTEGRATION.md` for adopting the starter in an existing site. External agents also read the repository `AGENTS.md`.

## License

MIT — see `LICENSE`.
