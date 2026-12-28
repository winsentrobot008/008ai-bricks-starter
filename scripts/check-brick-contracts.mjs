#!/usr/bin/env node
/**
 * check-brick-contracts - validates bricks.json and plugin-index.json, keeps
 * the two registries in parity, and verifies every page route mounts the
 * language switcher.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SLOTS = [
  "home.tile",
  "store.card",
  "pricing.card",
  "route",
  "api.module",
  "footer.link",
  "tools.slot",
  "docs.entry",
  "feedback.widget",
];
const TIERS = ["tier1-module", "tier2-app", "ui-brick", "internal", "shelf", "tool", "archived"];
const STATUSES = ["live", "preview", "migrating", "deprecated", "retired"];
const OFF_BEHAVIORS = ["hide-card-and-404-route", "hide-card-and-503-route", "hide-card-only"];
const RENDER_MODES = ["server", "client", "hybrid"];
const ID_RE = /^[a-z][a-z0-9-]{2,40}$/;
const ENV_RE = /^[A-Z][A-Z0-9_]+$/;
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

const problems = [];
const fail = (message) => problems.push(message);

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}

function checkPathExists(rel, where) {
  if (!fs.existsSync(path.join(ROOT, rel))) fail(`${where}: path does not exist: ${rel}`);
}

const bricks = readJson("src/config/bricks/bricks.json");
const index = readJson("src/config/plugins/plugin-index.json");

if (!Array.isArray(bricks)) fail("bricks.json must be an array");
if (index.schema !== "008ai.plugin-index/1") fail("plugin-index.json schema must be 008ai.plugin-index/1");
if (!Array.isArray(index.plugins)) fail("plugin-index.json plugins must be an array");

const brickById = new Map();
for (const [i, brick] of (Array.isArray(bricks) ? bricks : []).entries()) {
  const at = `bricks[${i}]`;
  if (!brick || typeof brick !== "object") {
    fail(`${at} must be an object`);
    continue;
  }
  if (brick.schema !== "008ai.brick/1") fail(`${at}.schema must be 008ai.brick/1`);
  if (!ID_RE.test(brick.id || "")) fail(`${at}.id is invalid`);
  if (brickById.has(brick.id)) fail(`${at}.id duplicated: ${brick.id}`);
  else brickById.set(brick.id, brick);
  if (!brick.name) fail(`${at}.name is required`);
  if (!SEMVER_RE.test(brick.version || "")) fail(`${at}.version must be semver`);
  if (!TIERS.includes(brick.tier)) fail(`${at}.tier is invalid`);
  if (!STATUSES.includes(brick.status)) fail(`${at}.status is invalid`);
  if (!brick.owner) fail(`${at}.owner is required`);
  if (typeof brick.enabled !== "boolean") fail(`${at}.enabled must be boolean`);
  if (!brick.switch || !ENV_RE.test(brick.switch.env || "")) fail(`${at}.switch.env is invalid`);
  if (typeof brick.switch?.default !== "boolean") fail(`${at}.switch.default must be boolean`);
  if (!OFF_BEHAVIORS.includes(brick.switch?.off_behavior)) fail(`${at}.switch.off_behavior is invalid`);
  if (!brick.location?.path) fail(`${at}.location.path is required`);
  else checkPathExists(brick.location.path, `${at}.location`);
  if (!Array.isArray(brick.mounts)) fail(`${at}.mounts must be an array`);
  for (const [j, mount] of (brick.mounts || []).entries()) {
    if (!SLOTS.includes(mount.slot)) fail(`${at}.mounts[${j}].slot is invalid`);
    if (mount.slot === "route" && !String(mount.path || "").startsWith("/")) {
      fail(`${at}.mounts[${j}].path must start with /`);
    }
  }
  if (!Array.isArray(brick.capabilities)) fail(`${at}.capabilities must be an array`);
  if (brick.billing !== null && typeof brick.billing !== "object") fail(`${at}.billing must be null or object`);
  if (!brick.lifecycle || typeof brick.lifecycle !== "object") fail(`${at}.lifecycle must be an object`);
  const iso = brick.isolation;
  if (!iso || typeof iso !== "object") fail(`${at}.isolation is required`);
  if (brick.tier === "ui-brick") {
    if (!brick.ui) fail(`${at}.ui is required for ui-brick`);
    else {
      if (brick.ui.schema !== "008ai.ui-brick/1") fail(`${at}.ui.schema must be 008ai.ui-brick/1`);
      if (!["shell", "optional"].includes(brick.ui.layer)) fail(`${at}.ui.layer is invalid`);
      if (!RENDER_MODES.includes(brick.ui.render_mode)) fail(`${at}.ui.render_mode is invalid`);
      if (brick.ui.layer === "shell") {
        if (brick.switch.default !== true) fail(`${at}: ui.layer shell requires switch.default true`);
        if (brick.enabled !== true) fail(`${at}: ui.layer shell requires enabled true`);
      }
      if (!brick.ui.isolation) fail(`${at}.ui.isolation is required`);
    }
  }
}

const pluginById = new Map();
for (const [i, plugin] of (Array.isArray(index.plugins) ? index.plugins : []).entries()) {
  const at = `plugins[${i}]`;
  if (!plugin || typeof plugin !== "object") {
    fail(`${at} must be an object`);
    continue;
  }
  if (!ID_RE.test(plugin.id || "")) fail(`${at}.id is invalid`);
  if (pluginById.has(plugin.id)) fail(`${at}.id duplicated: ${plugin.id}`);
  else pluginById.set(plugin.id, plugin);
  if (!["ui-brick", "tier1-module", "tier2-app", "internal", "shelf", "tool", "archived"].includes(plugin.tier)) {
    fail(`${at}.tier is invalid`);
  }
  if (typeof plugin.defaultEnabled !== "boolean") fail(`${at}.defaultEnabled must be boolean`);
  if (plugin.layer === "shell") {
    if (plugin.tier !== "ui-brick") fail(`${at}: layer shell is allowed only for ui-brick`);
    if (plugin.defaultEnabled !== true) fail(`${at}: layer shell requires defaultEnabled true`);
  }
  if (!plugin.source?.path) fail(`${at}.source.path is required`);
  else checkPathExists(plugin.source.path, `${at}.source`);
  if (!Array.isArray(plugin.mounts)) fail(`${at}.mounts must be an array`);
}

for (const [id, brick] of brickById) {
  const plugin = pluginById.get(id);
  if (!plugin) {
    fail(`brick ${id} has no plugin-index entry`);
    continue;
  }
  if (Boolean(plugin.defaultEnabled) !== Boolean(brick.switch.default)) {
    fail(`${id}: switch.default (bricks.json) and defaultEnabled (plugin-index.json) differ`);
  }
  const brickMounts = (brick.mounts || []).map((m) => `${m.slot}:${m.path || ""}:${m.position ?? ""}`).sort().join("|");
  const pluginMounts = (plugin.mounts || []).map((m) => `${m.slot}:${m.path || ""}:${m.position ?? ""}`).sort().join("|");
  if (brickMounts !== pluginMounts) fail(`${id}: mounts differ between bricks.json and plugin-index.json`);
}
for (const id of pluginById.keys()) {
  if (!brickById.has(id)) fail(`plugin ${id} has no bricks.json entry`);
}

function pageRoutes(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "api") continue;
      pageRoutes(full, out);
    } else if (entry.name === "page.tsx") {
      const rel = path.relative(path.join(ROOT, "src/app"), full).split(path.sep).join("/");
      const route = rel === "page.tsx" ? "/" : "/" + rel.replace(/\/page\.tsx$/, "");
      out.push(route);
    }
  }
  return out;
}

const routes = pageRoutes(path.join(ROOT, "src/app")).sort();
const switcher = brickById.get("language-switcher");
const mountedSwitchRoutes = new Set(
  (switcher?.mounts || []).filter((m) => m.slot === "route").map((m) => m.path)
);
for (const route of routes) {
  if (!mountedSwitchRoutes.has(route)) fail(`route ${route} does not mount language-switcher`);
}

if (problems.length) {
  console.log("brick contract check");
  for (const problem of problems) console.log("FAIL  " + problem);
  console.log("");
  console.log(`failed ${problems.length} contract assertion(s)`);
  process.exit(1);
}
console.log("brick contract check");
console.log(`bricks ${brickById.size} | plugins ${pluginById.size} | page routes ${routes.length}`);
console.log("");
console.log("PASS  registries in parity, shell bricks default-on, every page mounts language-switcher");
