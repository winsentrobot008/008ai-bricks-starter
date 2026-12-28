# Integration and Cooperation Guide

## 1. Adopt the foundation in an existing Next.js app

1. Copy these directories:
   - `src/i18n/`
   - `src/components/shell/`
   - `src/config/bricks/`
   - `src/config/plugins/`
   - `src/lib/payments/`
   - `scripts/check-i18n-integrity.mjs`
   - `scripts/check-brick-contracts.mjs`
   - `scripts/scan-secrets.mjs`
2. Wrap your root layout with `LanguageProvider`. Keep `DEFAULT_LANG` English on SSR; let the provider apply the stored or detected locale in an effect.
3. Mount `ShellHeader` (or `StandaloneShell` for utility pages) at the top of every page. Never add a second language control.
4. Move visible strings into `src/i18n/locales/en.json` and add one dictionary per additional locale. Register every locale in `src/i18n/dictionaries.ts`.
5. Add your routes to the `language-switcher` mounts in both `bricks.json` and `plugin-index.json`, then run `npm run check:contracts`.
6. Run `npm run check:i18n` and fix every reported key.

## 2. Adopt the payment templates

1. Copy `src/lib/payments/`, `src/config/payments/pricing.json` and the routes under `src/app/api/payments/`.
2. Replace sample amounts in `pricing.json` and set the matching env vars from `.env.example` in your secret store.
3. Keep only USD, EUR and SEK. If you add a currency, update the shared `SUPPORTED_CURRENCIES` list and the register schemas together.
4. Register webhook endpoints with each provider and store webhook secrets server-side only.
5. Verify signatures against the raw request body, make fulfillment idempotent, and never trust client-supplied prices or currencies.

## 3. Add a brick or sub-app

```bash
node tools/scaffold-brick.mjs --kind brick --id your-brick --dry-run
node tools/scaffold-brick.mjs --kind app --id your-app --route=your-app
```

Generated entries are optional and default-off. Review the generated component, translate the dictionary keys in every locale, then enable the brick in its manifest once it passes review.

## 4. Cooperation

- **Share a brick:** open a pull request with the component, its dictionary keys, registry entries and a short note describing the slots it consumes.
- **Share a locale:** add a new `locales/<lang>.json`, register it in `dictionaries.ts` and `LANGUAGES`, and make sure `check:i18n` passes.
- **Share an integration:** document provider-specific setup under `docs/` with placeholders only.
- **Report a security issue:** follow `SECURITY.md`; never open a public issue containing secrets or personal data.

## 5. Launch checklist

Before treating an adoption as complete:

- [ ] every page mounts a shared shell with `LanguageSwitcher`
- [ ] `npm run check:i18n` passes with zero errors
- [ ] `npm run check:contracts` passes
- [ ] `npm run check:secrets` reports zero hits
- [ ] `npm run typecheck` and `npm run build` pass
- [ ] payment routes return a clear configuration error when env vars are missing
