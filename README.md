# 008AI Bricks Starter

English | [繁體中文](README.zh-HK.md)

Open-source website foundation and brick system: shared shell components, a system-following language switcher, dictionary-driven copy with a static i18n gate, brick mount contracts, payment integration templates, a reusable Agent Skill and a scaffold CLI.

## What is inside

| Area | Path | Notes |
| --- | --- | --- |
| Shared shell | `src/components/shell/` | `ShellHeader`, `StandaloneShell`, `LanguageSwitcher` |
| Language module | `src/i18n/` | `config.ts` resolver, `LanguageProvider`, `dictionaries.ts`, `locales/en.json`, `locales/zh.json`, `locales/zh-HK.json` |
| i18n gate | `scripts/check-i18n-integrity.mjs` | Hardcoded-CJK, dictionary parity, placeholder and critical-key checks |
| Brick contracts | `src/config/bricks/`, `src/config/plugins/` | `bricks.json`, `brick.schema.json`, `plugin-index.json` |
| Payment templates | `src/lib/payments/`, `src/app/api/payments/` | Stripe Checkout (USD/EUR/SEK), PayPal Orders, webhook signature verification |
| Example pages | `src/app/` | Home, pricing with isolated settlement currency, standalone developer shell |
| Skill | `skills/i18n-brick-guard/` | Reusable Agent Skill for brick reuse, anti-hardcoding and language detection |
| Tools | `tools/scaffold-brick.mjs` | Generate a new brick or sub-app shell with dictionary and registry entries |
| Gate scripts | `scripts/` | `check:i18n`, `check:contracts`, `check:secrets` |

All payment credentials are placeholders. No real merchant IDs, Price IDs, keys, customer data, orders or internal routes are included.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional, required only for payment templates
npm run dev
```

Open http://localhost:3000. Use the language switcher in every page header; with no stored choice, the page follows your browser language and reacts to `languagechange`.

## Quality gates

```bash
npm run check:i18n       # dictionary parity + no hardcoded CJK UI copy
npm run check:contracts  # brick/plugin registry parity + every page mounts language-switcher
npm run check:secrets    # secret patterns and absolute-path scan (rule names + counts only)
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

SSR and the first client render always emit English; `LanguageProvider` applies the stored or detected locale in an effect, which prevents hydration mismatch. While no explicit choice exists, a `languagechange` listener keeps the page in sync with the system language. Server metadata uses the `NEXT_LOCALE` cookie first, then `Accept-Language` with q-value ordering.

All user-visible copy lives in `src/i18n/locales/*.json`. Add keys to `en.json` first, mirror them in every other locale, and use dot-path keys through `t()`.

## Currency isolation

Settlement currency is independent from site language. The pricing example stores currency under its own `checkout_currency` key; changing language never touches it. Only `USD`, `EUR` and `SEK` are accepted, validated on both the client and the server routes.

## Payment templates

- `src/lib/payments/stripe.ts` — Stripe-hosted Checkout Session for one plan in USD/EUR/SEK. Uses currency-specific Price ID env vars when set, otherwise inline `price_data` from `src/config/payments/pricing.json`.
- `src/lib/payments/paypal.ts` — PayPal Orders v2 create/capture helpers.
- `src/lib/payments/webhooks.ts` — Stripe raw-body signature verification and PayPal `verify-webhook-signature` verification.
- `src/app/api/payments/` — example route handlers for Stripe checkout, Stripe webhook, PayPal orders and PayPal webhook.

Configure credentials in `.env.local` (see `.env.example`). Without them, checkout routes return `503 PAYMENTS_NOT_CONFIGURED` and the pricing page shows a friendly notice. Always verify webhooks against the raw request body and persist an idempotency key before granting entitlements.

## Brick contracts

Bricks are declared in `src/config/bricks/bricks.json` (validated by `brick.schema.json`) and mirrored in `src/config/plugins/plugin-index.json`. `npm run check:contracts` enforces:

- unique ids, valid tiers, statuses and switches;
- shell bricks (`ui.layer: "shell"`) stay enabled and default-on;
- ordinary non-core bricks stay default-off;
- both registries agree on id, mounts and switch defaults;
- every page route mounts the `language-switcher` brick.

See `src/config/bricks/README.md` for the full rules.

## Scaffold a new brick or sub-app

```bash
# preview a new UI brick
node tools/scaffold-brick.mjs --kind brick --id promo-banner --dry-run

# generate a new route with shared shell + dictionary keys + registry entries
node tools/scaffold-brick.mjs --kind app --id report-studio --route=report-studio
```

Generated bricks are optional and default-off until reviewed and enabled. The CLI updates every dictionary under `src/i18n/locales/`, both registries, and adds the new route to the `language-switcher` mount list for sub-apps.

## Agent Skill

Copy `skills/i18n-brick-guard/` into your agent's skills directory. The skill instructs agents to reuse shell bricks, keep copy in dictionaries, follow the fixed language-detection order, keep currency isolated, and run the three launch gates before claiming completion. A review checklist lives in `skills/i18n-brick-guard/references/review-checklist.md`.

## Adopting in an existing site

Read `docs/INTEGRATION.md` for step-by-step integration and cooperation guidance.

## License

MIT — see `LICENSE`.
