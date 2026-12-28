# Review checklist

- [ ] New or changed route mounts `ShellHeader` or `StandaloneShell` with `LanguageSwitcher`.
- [ ] No duplicated language dropdown, header or shell implementation.
- [ ] Every visible string lives in every locale file and is read via `t()`.
- [ ] No Chinese characters in EN UI components, pages or metadata.
- [ ] Dictionary keys and placeholders match across all locales.
- [ ] Language resolution order is explicit choice -> legacy -> cookie -> `navigator.languages` -> `en`.
- [ ] `languagechange` is handled only while no explicit choice is stored.
- [ ] `<html lang>` and server metadata follow the resolved language.
- [ ] Language switching does not mutate the settlement currency or its storage key.
- [ ] Only USD, EUR and SEK are accepted by UI and server routes.
- [ ] New bricks are registered in both `bricks.json` and `plugin-index.json` with matching mounts.
- [ ] Shell bricks remain default-on; ordinary bricks remain default-off.
- [ ] No secrets, `.env` files, real identifiers, customer data or absolute machine paths.
- [ ] `npm run check:i18n`, `npm run check:contracts`, `npm run check:secrets`, `npm run typecheck` and `npm run build` all pass.
