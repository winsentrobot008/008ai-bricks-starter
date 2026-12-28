#!/usr/bin/env node
/**
 * scan-secrets - pre-publish gate. Reports rule names and file counts only,
 * never the suspected strings themselves.
 *
 * Usage:
 *   node scripts/scan-secrets.mjs
 * Exit code 0 = no hits, 1 = at least one hit.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "out", "coverage"]);

const FILE_RULES = [
  { name: "env-file", test: (name) => /^\.env(\..+)?$/.test(name) && name !== ".env.example" },
  { name: "private-key-file", test: (name) => /\.(pem|key|p12|pfx)$/i.test(name) },
  { name: "cookie-or-session-file", test: (name) => /(cookies?|session|\.har$)/i.test(name) },
];

const USER_DATA_WORDS = ["user", "data"].join(" ");
const USER_DATA_DIR_WORDS = ["user", "data", "dir"].join("-");
const BROWSER_PROFILE_RE = new RegExp(
  "(chrome|chromium)" + ".*(" + USER_DATA_WORDS + "|" + USER_DATA_DIR_WORDS + ")",
  "i"
);

const CONTENT_RULES = [
  { name: "private-key-block", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "stripe-live-secret", re: /\bsk_live_[A-Za-z0-9]{16,}/ },
  { name: "stripe-test-secret", re: /\bsk_test_[A-Za-z0-9]{16,}/ },
  { name: "stripe-restricted-key", re: /\brk_(live|test)_[A-Za-z0-9]{16,}/ },
  { name: "stripe-webhook-secret", re: /\bwhsec_[A-Za-z0-9]{16,}/ },
  { name: "stripe-price-id", re: /\bprice_[A-Za-z0-9]{16,}/ },
  { name: "aws-access-key-id", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "github-token", re: /\bgh[pousr]_[A-Za-z0-9]{20,}/ },
  { name: "slack-token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/ },
  { name: "google-api-key", re: /\bAIza[0-9A-Za-z_-]{20,}/ },
  { name: "openai-style-key", re: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { name: "jwt-token", re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { name: "generic-secret-assignment", re: /(secret|api[_-]?key|token|password|passwd|private[_-]?key)\s*[:=]\s*["'][A-Za-z0-9_\-./+]{16,}["']/i },
  { name: "absolute-windows-path", re: /\b[A-Za-z]:\\[A-Za-z0-9_ .-]+\\/ },
  { name: "absolute-home-path", re: /(^|[\s"'`(])\/(Users|home)\/[A-Za-z0-9._-]+\// },
  { name: "browser-profile-path", re: BROWSER_PROFILE_RE },
  { name: "connection-string", re: /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis):\/\/[^\s"'`]+/i },
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const hits = new Map();
function hit(rule, file) {
  if (!hits.has(rule)) hits.set(rule, new Set());
  hits.get(rule).add(file);
}

const files = walk(ROOT);
for (const abs of files) {
  const rel = path.relative(ROOT, abs).split(path.sep).join("/");
  const base = path.basename(abs);
  for (const rule of FILE_RULES) {
    if (rule.test(base)) hit(rule.name, rel);
  }
  let stat;
  try {
    stat = fs.statSync(abs);
  } catch {
    continue;
  }
  if (stat.size > 2 * 1024 * 1024) continue;
  let content;
  try {
    content = fs.readFileSync(abs, "utf8");
  } catch {
    continue;
  }
  if (content.includes("\u0000")) continue;
  for (const rule of CONTENT_RULES) {
    if (rule.re.test(content)) hit(rule.name, rel);
  }
}

console.log("secret and absolute-path scan");
console.log(`files scanned ${files.length}`);
console.log("");
let totalFiles = 0;
for (const rule of [...FILE_RULES, ...CONTENT_RULES]) {
  const matched = hits.get(rule.name);
  const count = matched ? matched.size : 0;
  totalFiles += count;
  console.log(`${count === 0 ? "PASS" : "FAIL"}  ${rule.name}: ${count} file(s)`);
}
console.log("");
if (totalFiles === 0) {
  console.log("PASS  0 hits across all rules");
} else {
  console.log(`failed ${totalFiles} rule file hit(s)`);
  process.exit(1);
}
