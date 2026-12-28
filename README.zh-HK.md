# 008AI 積木起步套件

[English](README.md) | **繁體中文**

開源網站底版與積木系統：共用外殼元件、跟隨系統的語言切換器、詞典驅動文案與靜態 i18n 檢查、積木掛載契約、支付整合範本、可重用的 Agent Skill，以及積木腳手架 CLI。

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

打開 http://localhost:3000 就會見到網站。每個頁面頂部都有語言切換器；未手動選擇語言時，會跟隨瀏覽器語言，系統語言改變時亦會自動更新。

## 「插上積木」：新增一個模組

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

之後只改自己模組內的文案與邏輯，再執行檢查確認無誤即可。

## 「拔掉積木」：移除一個模組

把積木拆走時，只需要清理以下幾項：

1. 刪除 `src/modules/<id>/` 資料夾；如果是子應用，同時刪除對應的 `src/app/<route>/page.tsx`；
2. 從 `src/config/bricks/bricks.json` 和 `src/config/plugins/plugin-index.json` 移除該積木的登記項目；子應用要順手把該路由從 `language-switcher` 的掛載清單移除；
3. 刪除 `src/i18n/locales/` 各詞典入面對應的 `modules.<id>*` key；
4. 如果其他頁面有 import 或連結指向它，一併移除。

**不要改動 `src/components/shell/` 的共用外殼**。外殼是全站共用積木，任何模組都不應依賴或改寫它。

## 改文案：只改詞典，不要硬編碼

所有俾用戶睇到嘅文字都放在 `src/i18n/locales/`：

- `en.json` — 英文（主詞典，先加 key 到這裡）
- `zh.json` — 簡體中文
- `zh-HK.json` — 繁體中文（貼近香港常用書面用語）

在程式碼中用 `t("dot.path.key")` 讀取，不要在元件內直接寫任何語言的文字。新增 key 時，記得三個詞典同步加入，格式與 `{placeholder}` 佔位符要保持一致。

語言解析順序固定為：手動選擇（`localStorage` 的 `app_lang`）→ 舊 key → `NEXT_LOCALE` cookie → 瀏覽器語言 → 預設英文。瀏覽器偏好 `zh-HK`、`zh-MO`、`zh-Hant`、`zh-TW` 會命中繁體中文；`zh`、`zh-CN`、`zh-Hans` 命中簡體中文；其他預設英文。

## 支付幣種與介面語言分開

結算幣種獨立於介面語言：只支援 `USD`、`EUR`、`SEK`。切換網站語言絕對不會改變用戶已選的結算幣種，幣種只由付款頁自己的設定決定。

## 提交 PR 前的檢查

```bash
npm run check:i18n       # 詞典 key 一致性、佔位符檢查、禁止硬編碼中文
npm run check:contracts  # 積木與插件登記一致、每頁都有語言切換器
npm run check:secrets    # 掃描密鑰與絕對路徑，必須 0 命中
npm run typecheck
npm run build
```

最起碼要執行：

```bash
node scripts/scan-secrets.mjs
```

確認顯示 **0 命中**，亦不要將 `.env.local`、金鑰或任何密碼提交上去。

## 目錄速覽

| 區域 | 路徑 | 說明 |
| --- | --- | --- |
| 共用外殼 | `src/components/shell/` | `ShellHeader`、`StandaloneShell`、`LanguageSwitcher`（只讀取，不要為模組改動） |
| 語言模組 | `src/i18n/` | 解析規則、`LanguageProvider`、詞典註冊與 `locales/*.json` |
| 積木登記 | `src/config/bricks/`、`src/config/plugins/` | 積木與插件清單、契約 schema |
| 支付範本 | `src/lib/payments/`、`src/app/api/payments/` | Stripe Checkout、PayPal Orders、webhook 驗簽（全部為預留位置） |
| 腳手架 | `tools/scaffold-brick.mjs` | 生成新積木或子應用 |
| 檢查腳本 | `scripts/` | `check:i18n`、`check:contracts`、`check:secrets` |
| 技能 | `skills/i18n-brick-guard/` | 可重用的 Agent 規則與檢查清單 |

更詳細的英文說明與整合指引請看 [README.md](README.md) 和 `docs/INTEGRATION.md`。

## 授權

MIT，詳見 `LICENSE`。
