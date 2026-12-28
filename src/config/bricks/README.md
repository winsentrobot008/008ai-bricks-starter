# Brick and plugin mount contracts

Two registries describe the same set of bricks:

- `src/config/bricks/bricks.json` — brick manifests validated by `brick.schema.json`.
- `src/config/plugins/plugin-index.json` — runtime switch and mount index.

Rules enforced by `npm run check:contracts`:

1. Every brick id is unique and matches `^[a-z][a-z0-9-]{2,40}$`.
2. `ui.layer: "shell"` bricks are mandatory shell surfaces and must be `enabled: true` with `switch.default: true`; they are the only default-on exception.
3. Ordinary non-core bricks stay default-off (`switch.default: false`, `defaultEnabled: false`).
4. A brick and its plugin entry share the same id, mounts and switch default.
5. Every `location.path` and `source.path` exists in the repository.
6. Every page route under `src/app` (excluding `src/app/api`) is listed in the `language-switcher` route mounts, so no page can drop the language control.

Template bricks shipped default-off: `checkout-result` (`/checkout/success`, `/checkout/cancel`), `privacy-policy` (`/privacy`), `consent-banner` (`ConsentBanner`), `error-pages` (`not-found.tsx`, `error.tsx`), `auth-guard` (`src/lib/auth/guard.ts`) and `api-errors` (`src/lib/api/errors.ts`). Each has a matching switch in `.env.example` (`BRICK_<ID>_ENABLED`).

Generate a new brick or sub-app shell with:

```bash
node tools/scaffold-brick.mjs --kind brick --id promo-banner --route=promo-banner --dry-run
```
