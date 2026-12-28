#!/usr/bin/env node
/**
 * check-i18n-integrity - static i18n gate for the starter.
 *
 * The app keeps one dictionary per locale (src/i18n/locales/*.json) and renders
 * DEFAULT_LANG ("en") during SSR. This gate catches:
 *
 *   1. a user-visible string that never reaches the dictionary
 *      (ERR_I18N_HARDCODED / ERR_I18N_METADATA_LEAK);
 *   2. dictionary drift - missing keys, placeholder drift, English left in zh
 *      (ERR_I18N_DICT_PARITY / ERR_I18N_DICT_LEAK / ERR_I18N_DICT_UNTRANSLATED /
 *      ERR_I18N_MISSING_KEY / ERR_I18N_CRITICAL_KEY / ERR_I18N_PLACEHOLDER_*).
 *
 * Usage:
 *   node scripts/check-i18n-integrity.mjs
 * Exit code 0 = clean, 1 = at least one violation.
 */

import fs from "node:fs";
import path from "node:path";

/** Simplified-CJK block forbidden in the EN view. */
export const CJK = /[\u4e00-\u9fa5]/;

/** Namespaces that identify an i18n key literal in source. */
const NAMESPACES = ["common", "menu", "home", "pricing", "billing", "developers", "modules"];
const KEY_LITERAL = new RegExp(
  `(["'\`])((?:${NAMESPACES.join("|")})\\.[A-Za-z0-9_]+)\\1`,
  "g"
);

/**
 * Critical UI blocks inspected by name. Every listed key must appear as a
 * literal in that file so a refactor cannot quietly unplug the block.
 */
const CRITICAL_BLOCKS = [
  {
    id: "language-switcher",
    file: "src/components/shell/LanguageSwitcher.tsx",
    keys: ["common.switchLanguage"],
  },
  {
    id: "pricing-panel",
    file: "src/components/pricing/PricingPanel.tsx",
    keys: ["billing.checkoutTitle", "billing.checkoutNote", "pricing.currencyNotice"],
  },
];

/** Keys that must exist AND carry a real translation rather than English residue. */
const MUST_TRANSLATE = [
  "common.switchLanguage",
  "common.openMenu",
  "common.closeMenu",
  "billing.checkoutTitle",
  "billing.checkoutNote",
  "pricing.currencyNotice",
  "pricing.singleName",
  "pricing.creatorName",
];

/** Designated bilingual data pairs (nameZh / labelZh / zh: / *_ZH). */
const BILINGUAL_LINE = /(?:\b[A-Za-z]+Zh\b\s*[:=])|(?:[{,(]\s*"?zh"?\s*:)|(?:_ZH\s*=)/;

/** Trees that are not part of the public UI surface, each with its reason. */
const EXCLUDED = [
  { re: /(^|\/)app\/api\//, reason: "server API payloads, never rendered as UI" },
  { re: /(^|\/)lib\/payments\//, reason: "server-side payment internals" },
];

/** Flattens a nested dictionary into dotted keys. */
function flatten(source, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(source)) {
    const dotted = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) flatten(value, dotted, out);
    else out[dotted] = String(value);
  }
  return out;
}

function placeholders(value) {
  return new Set([...String(value).matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)].map((match) => match[1]));
}

/** Blanks out comments while preserving line count and string literals. */
export function stripComments(source) {
  let out = "";
  let state = null;
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (state === "//") {
      if (ch === "\n") { state = null; out += ch; } else out += " ";
      i += 1;
    } else if (state === "/*") {
      if (ch === "*" && next === "/") { state = null; out += "  "; i += 2; }
      else { out += ch === "\n" ? "\n" : " "; i += 1; }
    } else if (state) {
      out += ch;
      if (ch === "\\") { out += next ?? ""; i += 2; }
      else { if (ch === state) state = null; i += 1; }
    } else if (ch === "/" && next === "/") { state = "//"; out += "  "; i += 2; }
    else if (ch === "/" && next === "*") { state = "/*"; out += "  "; i += 2; }
    else {
      if (ch === "\"" || ch === "'" || ch === "`") state = ch;
      out += ch;
      i += 1;
    }
  }
  return out;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/^(node_modules|\.next|\.git)$/.test(entry.name)) walk(full, out);
    } else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

function isUiSurface(rel) {
  if (EXCLUDED.some((rule) => rule.re.test(rel))) return false;
  if (/^src\/app\/.*\/(page|layout)\.tsx$/.test(rel)) return true;
  if (rel === "src/app/page.tsx") return true;
  if (/^src\/components\//.test(rel)) return true;
  if (/^src\/lib\/shared\//.test(rel)) return true;
  if (/^src\/modules\//.test(rel)) return true;
  return false;
}

function uiFiles(appDir) {
  return ["app", "components", "lib", "modules"]
    .flatMap((dir) => walk(path.join(appDir, "src", dir)))
    .map((abs) => ({ abs, rel: path.relative(appDir, abs).split(path.sep).join("/") }))
    .filter((file) => isUiSurface(file.rel));
}

/** Runs every static assertion and returns { ok, problems, stats }. */
export function checkI18nIntegrity(appDir) {
  const problems = [];
  const localesDir = path.join(appDir, "src", "i18n", "locales");
  const en = flatten(JSON.parse(fs.readFileSync(path.join(localesDir, "en.json"), "utf8")));
  const zh = flatten(JSON.parse(fs.readFileSync(path.join(localesDir, "zh.json"), "utf8")));
  const files = uiFiles(appDir);
  const sources = new Map(files.map((file) => [file.rel, stripComments(fs.readFileSync(file.abs, "utf8"))]));

  const missingZh = Object.keys(en).filter((key) => !(key in zh));
  const extraZh = Object.keys(zh).filter((key) => !(key in en));
  if (missingZh.length || extraZh.length) {
    problems.push({
      code: "ERR_I18N_DICT_PARITY",
      detail: `en/zh key sets differ - missing in zh.json: [${missingZh.join(", ")}]; not in en.json: [${extraZh.join(", ")}]`,
    });
  }

  const extraLocaleFiles = fs
    .readdirSync(localesDir)
    .filter((name) => name.endsWith(".json") && name !== "en.json" && name !== "zh.json")
    .sort();
  for (const file of extraLocaleFiles) {
    const dict = flatten(JSON.parse(fs.readFileSync(path.join(localesDir, file), "utf8")));
    const missing = Object.keys(en).filter((key) => !(key in dict));
    const extra = Object.keys(dict).filter((key) => !(key in en));
    if (missing.length || extra.length) {
      problems.push({
        code: "ERR_I18N_DICT_PARITY",
        detail: `en/${file} key sets differ - missing in ${file}: [${missing.join(", ")}]; not in en.json: [${extra.join(", ")}]`,
      });
    }
    for (const key of Object.keys(en)) {
      if (!(key in dict)) continue;
      const expected = placeholders(en[key]);
      const actual = placeholders(dict[key]);
      const missingVars = [...expected].filter((name) => !actual.has(name));
      const extraVars = [...actual].filter((name) => !expected.has(name));
      if (missingVars.length || extraVars.length) {
        problems.push({
          code: "ERR_I18N_PLACEHOLDER_MISMATCH",
          detail: `${key} placeholder drift - missing in ${file}: [${missingVars.join(", ")}]; extra in ${file}: [${extraVars.join(", ")}]`,
        });
      }
      if (/\{\{|\}\}/.test(dict[key])) {
        problems.push({
          code: "ERR_I18N_PLACEHOLDER_SYNTAX",
          detail: `${key} in ${file} uses double-brace placeholders; the runtime interpolates single braces`,
        });
      }
    }
    for (const key of MUST_TRANSLATE) {
      if (!(key in dict)) {
        problems.push({ code: "ERR_I18N_DICT_PARITY", detail: `${key} is missing from ${file}` });
      } else if (dict[key] === en[key]) {
        problems.push({ code: "ERR_I18N_DICT_UNTRANSLATED", detail: `${key} is byte-identical in en.json and ${file}` });
      } else if (!CJK.test(dict[key])) {
        problems.push({ code: "ERR_I18N_DICT_UNTRANSLATED", detail: `${key} carries no Chinese characters in ${file}` });
      }
    }
  }

  const enLeaks = Object.entries(en).filter(([, value]) => CJK.test(value)).map(([key]) => key);
  if (enLeaks.length) {
    problems.push({ code: "ERR_I18N_DICT_LEAK", detail: `en.json holds Chinese characters at: ${enLeaks.join(", ")}` });
  }

  for (const key of Object.keys(en)) {
    if (!(key in zh)) continue;
    const expected = placeholders(en[key]);
    const actual = placeholders(zh[key]);
    const missing = [...expected].filter((name) => !actual.has(name));
    const extra = [...actual].filter((name) => !expected.has(name));
    if (missing.length || extra.length) {
      problems.push({
        code: "ERR_I18N_PLACEHOLDER_MISMATCH",
        detail: `${key} placeholder drift - missing in zh: [${missing.join(", ")}]; extra in zh: [${extra.join(", ")}]`,
      });
    }
    if (/\{\{|\}\}/.test(en[key]) || /\{\{|\}\}/.test(zh[key])) {
      problems.push({
        code: "ERR_I18N_PLACEHOLDER_SYNTAX",
        detail: `${key} uses double-brace placeholders; the runtime interpolates single braces`,
      });
    }
  }

  for (const key of MUST_TRANSLATE) {
    if (!(key in en)) {
      problems.push({ code: "ERR_I18N_DICT_PARITY", detail: `${key} is missing from en.json` });
    } else if (!(key in zh)) {
      problems.push({ code: "ERR_I18N_DICT_PARITY", detail: `${key} is missing from zh.json` });
    } else if (zh[key] === en[key]) {
      problems.push({ code: "ERR_I18N_DICT_UNTRANSLATED", detail: `${key} is byte-identical in en.json and zh.json` });
    } else if (!CJK.test(zh[key])) {
      problems.push({ code: "ERR_I18N_DICT_UNTRANSLATED", detail: `${key} carries no Chinese characters in zh.json` });
    }
  }

  const referenced = new Map();
  for (const [rel, code] of sources) {
    for (const match of code.matchAll(KEY_LITERAL)) {
      if (!referenced.has(match[2])) referenced.set(match[2], new Set());
      referenced.get(match[2]).add(rel);
    }
  }
  for (const [key, where] of referenced) {
    const missing = !(key in en) ? "en.json" : !(key in zh) ? "zh.json" : null;
    if (missing) {
      problems.push({
        code: "ERR_I18N_MISSING_KEY",
        detail: `${key} referenced by ${[...where].join(", ")} but absent from ${missing}`,
      });
    }
  }

  for (const block of CRITICAL_BLOCKS) {
    const code = sources.get(block.file);
    if (code === undefined) {
      problems.push({ code: "ERR_I18N_CRITICAL_KEY", detail: `${block.id}: ${block.file} not found in the UI scan` });
      continue;
    }
    const gone = block.keys.filter((key) => !code.includes(key));
    if (gone.length) {
      problems.push({
        code: "ERR_I18N_CRITICAL_KEY",
        detail: `${block.id} (${block.file}) no longer references: ${gone.join(", ")}`,
      });
    }
  }

  for (const [rel, code] of sources) {
    code.split(/\r?\n/).forEach((line, index) => {
      if (!CJK.test(line)) return;
      const marker = line.search(BILINGUAL_LINE);
      if (marker !== -1 && line.search(CJK) > marker) return;
      const isMetadata = /^src\/app\/.*\/(page|layout)\.tsx$/.test(rel) || rel === "src/app/page.tsx";
      problems.push({
        code: isMetadata ? "ERR_I18N_METADATA_LEAK" : "ERR_I18N_HARDCODED",
        detail: `${rel}:${index + 1} ${line.trim().slice(0, 120)}`,
      });
    });
  }

  return {
    ok: problems.length === 0,
    problems,
    stats: { keys: Object.keys(en).length, uiFiles: files.length, referenced: referenced.size, locales: 2 + extraLocaleFiles.length },
  };
}

/** Human-readable one-liner per problem. */
export function formatProblems(problems) {
  return problems.map((problem) => `${problem.code}: ${problem.detail}`);
}

function isDirectRun() {
  return process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href;
}

if (isDirectRun()) {
  const result = checkI18nIntegrity(path.resolve(process.cwd()));
  console.log("i18n integrity");
  console.log(`dictionary keys ${result.stats.keys} | UI files scanned ${result.stats.uiFiles} | key references ${result.stats.referenced} | locales ${result.stats.locales}`);
  console.log("");
  if (result.ok) {
    console.log("PASS  no hardcoded CJK in the EN surface, dictionaries in sync");
  } else {
    for (const line of formatProblems(result.problems)) console.log("FAIL  " + line);
    console.log("");
    console.log(`failed ${result.problems.length} i18n assertion(s)`);
  }
  process.exit(result.ok ? 0 : 1);
}
