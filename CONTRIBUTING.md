# Contributing

Thanks for helping improve 008AI Bricks Starter.

## Development flow

1. Open an issue or discussion for non-trivial changes before writing code.
2. Create a topic branch from `main`.
3. Keep changes focused; do not mix unrelated refactors.
4. Run every gate before opening a pull request:

```bash
npm run check:i18n
npm run check:contracts
npm run check:secrets
npm run typecheck
```

## Rules

- **No hardcoded UI copy.** Add keys to `src/i18n/locales/en.json` and every other locale, then reference them through `t()`. CJK characters are forbidden in EN UI source.
- **Reuse bricks.** Mount `ShellHeader`, `StandaloneShell` or `LanguageSwitcher`; never copy a language control into a page. Register new bricks in `bricks.json` and `plugin-index.json`.
- **Keep language and currency separate.** A language switch must never change the settlement currency. Only USD, EUR and SEK are supported.
- **No secrets or private data.** Never commit `.env*` files, keys, webhook secrets, tokens, cookies, logs, orders or customer data. Use placeholders in documentation and `.env.example`.
- **No machine-specific absolute paths.** Use relative paths or environment variables.
- **Template payments only.** Provider integrations must stay abstract and placeholder-driven; no merchant-specific routes or live identifiers.

## New brick or app

Use the scaffold tool instead of hand-editing every file:

```bash
node tools/scaffold-brick.mjs --kind brick --id my-brick --dry-run
node tools/scaffold-brick.mjs --kind app --id my-app --route=my-app
```

Then translate the generated dictionary entries and confirm the registries and gates pass.

## Commit style

Use short conventional commits such as `feat(bricks): add ...`, `fix(i18n): ...`, `docs: ...`. By contributing you agree your contribution is licensed under the MIT License.
