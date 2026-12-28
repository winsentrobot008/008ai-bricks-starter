# 008AI 積木起步套件

[English](README.md) | **繁體中文**

開源網站底版與可插拔積木系統：共用外殼元件、跟隨系統的語言切換器（英文 / 簡體中文 / 香港繁體中文）、詞典驅動文案與靜態 i18n 檢查、積木掛載契約、支付整合範本與付款結果頁、合規頁面範本、可重用的 Agent Skill，以及積木腳手架 CLI。

## 三步開始

照著做，幾分鐘內就可以在本機看到網站：

```bash
# 1. 下載專案
git clone https://github.com/winsentrobot008/008ai-bricks-starter.git
cd 008ai-bricks-starter

# 2. 複製環境變數範本（只有試支付功能才需要改入面內容）
cp .env.example .env.local

# 3. 安裝依賴並啟動開發伺服器
npm install
npm run dev
```

Windows PowerShell 可以用這句代替第二步：

```powershell
Copy-Item .env.example .env.local
```

打開 http://localhost:3000 就會見到網站。每個頁面頂部都有語言切換器；未手動選擇語言時，會跟隨瀏覽器語言（`zh-HK`、`zh-MO`、`zh-Hant`、`zh-TW` 會命中繁體中文），系統語言改變時亦會自動更新。

## 有咩積木

| 積木 | 路徑 | 說明 |
| --- | --- | --- |
| 共用外殼 | `src/components/shell/` | `ShellHeader`、`StandaloneShell`、`LanguageSwitcher`（穩定共用層，唔好為模組改動） |
| 多語言 | `src/i18n/`、`src/i18n/locales/*.json` | en / zh / zh-HK 三套詞典對齊，瀏覽器偏好自動命中 |
| 支付 | `src/lib/payments/`、`src/config/payments/`、`src/app/api/payments/` | Stripe / PayPal 結帳範本、webhook 驗簽骨架、USD / EUR / SEK 定價設定 |
| 付款結果頁 | `src/app/checkout/success/`、`src/app/checkout/cancel/` | 支付成功與取消回調頁範本，介面語言同結算幣種分開 |
| 私隱政策 | `src/app/privacy/` | GDPR 友好佔位範本，上線前要換成正式內容 |
| 私隱同意橫幅 | `src/components/compliance/ConsentBanner.tsx` | 只佔必要儲存，可選儲存預設關閉，直到訪客接受 |
| 錯誤 / 404 頁 | `src/app/not-found.tsx`、`src/app/error.tsx` | 共用 404 同通用錯誤頁，唔會顯示技術細節 |
| 定價 / 開發者頁 | `src/app/pricing/`、`src/app/developers/` | 定價頁與獨立外殼工具頁 |
| 認證與 API 骨架 | `src/lib/auth/guard.ts`、`src/lib/api/errors.ts`、`src/app/api/account/me/` | 佔位工作階段 / 角色守衛、統一 `apiOk` / `apiError` 回應格式 |
| 腳手架 | `tools/scaffold-brick.mjs` | 一鍵生成新積木或頁面級子應用 |

所有密鑰與商戶資料都係佔位符，套件唔包含任何真實密鑰、Price ID、客戶資料、訂單或私人路由。

## 「插上積木」：新增或啟用一個模組

用內建腳手架一次生成模組檔案、詞典 key 和登記資料：

```bash
# 先預覽會改哪些檔案（不會寫入）
node tools/scaffold-brick.mjs --kind brick --id promo-banner --dry-run

# 生成一個頁面級子應用（連路由、共用外殼、語言切換器掛載一併處理）
node tools/scaffold-brick.mjs --kind app --id report-studio --route=report-studio
```

腳手架會自動完成：

- 建立 `src/modules/<id>/index.tsx`；`--kind app` 另建 `src/app/<route>/page.tsx`；
- 在 `src/config/bricks/bricks.json` 和 `src/config/plugins/plugin-index.json` 登記積木（預設關閉，審核後才啟用）；
- 在 `src/i18n/locales/` 全部詞典（`en.json`、`zh.json`、`zh-HK.json`）加入對應的 `modules.<id>Title` 與 `modules.<id>Body`；
- 子應用會自動掛上語言切換器。

要啟用一個積木：在 `bricks.json` 把 `enabled` 和 `switch.default` 設為 `true`，在 `plugin-index.json` 把 `defaultEnabled` 設為 `true`，或者在 `.env.local` 設定對應的 `BRICK_<ID>_ENABLED=true` 開關。本套件預設關閉的範本積木有：`checkout-result`、`privacy-policy`、`consent-banner`、`error-pages`、`auth-guard`、`api-errors`；三個外殼積木（`site-header`、`language-switcher`、`standalone-shell`）係唯一預設開啟的例外。

## 「拔掉積木」：停用或移除一個模組

**暫時停用**：將對應開關設為 `false`，或者移除環境變數開關，保留預設關閉的登記項目。

**完全移除**：

1. 刪除 `src/modules/<id>/` 資料夾；如果是子應用，同時刪除對應的 `src/app/<route>/page.tsx`；
2. 從 `src/config/bricks/bricks.json` 和 `src/config/plugins/plugin-index.json` 移除該積木的登記項目；子應用要順手把該路由從 `language-switcher` 與 `standalone-shell` 的掛載清單移除；
3. 刪除 `src/i18n/locales/` 各詞典入面對應的 key；
4. 如果其他頁面有 import 或連結指向它，一併移除；
5. 私隱同意橫幅要額外從 `src/app/layout.tsx` 移除 `<ConsentBanner />` 及對應 `consent.*` 詞典 key。

**不要改動 `src/components/shell/` 的共用外殼**。外殼是全站共用積木，任何模組都不應依賴或改寫它。

## 改文案：只改詞典，不要硬編碼

所有俾用戶睇到嘅文字都放在 `src/i18n/locales/`：

- `en.json` — 英文（主詞典，先加 key 到這裡）
- `zh.json` — 簡體中文
- `zh-HK.json` — 繁體中文（貼近香港常用書面用語）

在程式碼中用 `t("dot.path.key")` 讀取，不要在元件內直接寫任何語言的文字。新增 key 時，記得三個詞典同步加入，格式與 `{placeholder}` 佔位符要保持一致。

語言解析順序固定為：手動選擇（`localStorage` 的 `app_lang`）→ 舊 key → `NEXT_LOCALE` cookie → 瀏覽器語言 → 預設英文。瀏覽器偏好 `zh-HK`、`zh-MO`、`zh-Hant`、`zh-TW` 會命中繁體中文；`zh`、`zh-CN`、`zh-Hans` 命中簡體中文；其他預設英文。

## 支付幣種與介面語言分開

結算幣種獨立於介面語言：只支援 `USD`、`EUR`、`SEK`。切換網站語言絕對不會改變用戶已選的結算幣種，幣種只由付款頁自己的設定決定。付款成功與取消頁（`/checkout/success`、`/checkout/cancel`）同樣跟隨介面語言，但唔會改動幣種。

## 提交 PR 前的檢查

```bash
node scripts/scan-secrets.mjs   # 掃描密鑰與絕對路徑，必須顯示 0 命中
npm run check:i18n              # 詞典 key 一致性、佔位符檢查、禁止硬編碼中文
npm run check:contracts         # 積木與插件登記一致、每頁都有語言切換器
npm run typecheck
npm run build
```

最起碼要執行 `node scripts/scan-secrets.mjs`，確認顯示 **0 命中**，亦不要將 `.env.local`、金鑰或任何密碼提交上去。

更詳細的英文說明與整合指引請看 [README.md](README.md) 和 `docs/INTEGRATION.md`。

## 授權

MIT，詳見 `LICENSE`。
