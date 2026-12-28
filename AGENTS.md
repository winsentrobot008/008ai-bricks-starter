# AGENTS.md

## Purpose & Scope

This repository is a sanitized plug-and-play starter kit for websites and page-level apps built with Next.js App Router, React, TypeScript and Tailwind CSS. It ships shared shell components, a system-following i18n layer (English, Simplified Chinese, Traditional Chinese for Hong Kong), payment and compliance templates, brick registries and a scaffold CLI. All configuration values in this repository are placeholders.

## Architecture & Plug-and-Play Bricks

- **Never modify the shared shell** in `src/components/shell/` unless the user explicitly asks to upgrade the base layer. Feature work belongs in independent brick modules.
- **Plug in a brick**: prefer generating a self-contained module with `node tools/scaffold-brick.mjs --kind brick|app --id <kebab-id> --route=<path> --dry-run` first, then run it without `--dry-run`. The CLI creates `src/modules/<id>/index.tsx` (plus `src/app/<route>/page.tsx` for apps), adds dictionary keys to all locales, and registers the brick as default-off in `src/config/bricks/bricks.json` and `src/config/plugins/plugin-index.json`.
- Enable a brick only after review: set `enabled: true` and `switch.default: true` in `bricks.json`, `defaultEnabled: true` in `plugin-index.json`, or set the matching `BRICK_<ID>_ENABLED=true` switch locally. Keep optional bricks default-off; only `ui.layer: "shell"` bricks stay default-on.
- **Unplug a brick**: remove its module directory or route files, delete its entry from both registries, remove its route from the `language-switcher` and `standalone-shell` mounts if it is a page, delete its dictionary keys from every locale, and remove any imports or links pointing to it. Do not break other pages or the shared shell.
- Every page under `src/app` (excluding `src/app/api`) must mount the language switcher through the registry contract. `npm run check:contracts` enforces this.
- Keep changes focused: do not refactor unrelated code, do not rename public brick ids, and do not bypass the registries by mounting components ad hoc.

## i18n Rules

- Never hardcode user-visible copy in UI components. Put every string in `src/i18n/locales/*.json` and read it with `t("dot.path.key")`.
- Keep keys aligned across `en.json`, `zh.json` and `zh-HK.json`. Add new keys to `en.json` first, then mirror them. Placeholders such as `{name}` must match across locales.
- `zh-HK.json` uses Traditional Chinese with Hong Kong written usage. Browser preferences `zh-HK`, `zh-MO`, `zh-Hant` and `zh-TW` resolve to Traditional Chinese.
- Resolution order is fixed: explicit `app_lang` choice, legacy key, `NEXT_LOCALE` cookie, `navigator.languages`, default `en`. Keep the `languagechange` listener active while no explicit choice exists.
- Interface language and settlement currency (`USD`, `EUR`, `SEK` only) are independent. Switching language must never change the selected currency.

## Security & Secrets Rules

- Never read, print, commit, or paste `.env` or `.env.local`, keys, tokens, cookies, connection strings, or real merchant account data.
- Use `.env.example` as the placeholder template. Keep every credential, price id, webhook id and merchant value a placeholder string.
- Do not hardcode production domains, private endpoints or real configuration in code, docs, tests or comments.
- Keep the Stripe/PayPal webhook verification skeletons intact; verify against the raw request body and never log sensitive payloads.
- Respect the built-in scan rules: do not create files named like environment files (other than `.env.example`), private key files, cookie/session files, or HAR dumps, and do not write absolute machine paths.

## Payment & Compliance Templates

- Payment helpers live in `src/lib/payments/` with pricing config in `src/config/payments/` and example routes in `src/app/api/payments/`. Keep supported currencies limited to `USD`, `EUR` and `SEK`, and keep Stripe and PayPal as the only providers.
- Checkout routes redirect to `/checkout/success` and `/checkout/cancel`. These result pages belong to the `checkout-result` brick and must stay language-aware without touching the selected currency.
- Compliance surfaces (`/privacy`, `ConsentBanner`, 404 and error pages) are GDPR-friendly placeholders. Keep them free of personal data and replace placeholders only with reviewed copy supplied by the user.
- The auth guard in `src/lib/auth/guard.ts` and the helpers in `src/lib/api/errors.ts` are placeholder skeletons. Never present them as production authentication, and do not wire real accounts or credentials into them.
- Optional template bricks shipped default-off: `checkout-result`, `privacy-policy`, `consent-banner`, `error-pages`, `auth-guard`, `api-errors`. Each has a matching `BRICK_<ID>_ENABLED` switch in `.env.example`.

## Workflow & Verification

- Think before coding; simplicity first. Read the relevant files, make the smallest correct change, and avoid unrelated refactors.
- Before every commit or pull request, run and confirm:
  - `node scripts/scan-secrets.mjs` — must report `0 hits`
  - `npm run check:i18n`
  - `npm run check:contracts`
  - `npm run typecheck`
  - `npm run build`
- Stage only explicit file paths; never use broad staging commands, and never commit generated build output or local environment files.
- Update `README.md` and `README.zh-HK.md` in the same change when adding, enabling or removing a brick.
- Do not claim a check passed unless the command actually ran; preserve the first error, state any skipped or unverified item, and do not invent results.
- Report what was changed, which commands were run, and anything left unverified.

## Docs Pointer

- English guide: `README.md`
- Traditional Chinese (Hong Kong) guide: `README.zh-HK.md`
- Integration notes: `docs/INTEGRATION.md`
- Brick contract rules: `src/config/bricks/README.md`
- Reusable guard checklist: `skills/i18n-brick-guard/SKILL.md`
