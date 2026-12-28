#!/usr/bin/env node
/**
 * scaffold-brick - generate a new brick or sub-app shell with dictionary keys
 * and registry entries.
 *
 * Examples:
 *   node tools/scaffold-brick.mjs --kind brick --id promo-banner --dry-run
 *   node tools/scaffold-brick.mjs --kind app --id report-studio --route=report-studio
 *
 * Options:
 *   --kind brick|app   brick (UI component) or app (component + page route)
 *   --id <kebab-case>  brick id, 3-40 chars, lowercase letters/digits/hyphens
 *   --route </path>    page route for app kind (defaults to /<id>)
 *   --title <text>     human-readable name (defaults to title-cased id)
 *   --root <dir>       project root (defaults to current directory)
 *   --dry-run          validate and print the plan without writing files
 */

import fs from "node:fs";
import path from "node:path";

const ID_RE = /^[a-z][a-z0-9-]{2,40}$/;
const ROUTE_RE = /^\/(?:[a-z0-9-]+\/?)*$/;

function parseArgs(argv) {
  const args = { kind: "brick", dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--dry-run") args.dryRun = true;
    else if (token === "--help" || token === "-h") args.help = true;
    else if (token.startsWith("--") && token.includes("=")) {
      const index = token.indexOf("=");
      const key = token.slice(2, index);
      const value = token.slice(index + 1);
      if (!value) throw new Error(`Missing value for --${key}`);
      args[key] = value;
    } else if (token.startsWith("--")) {
      const key = token.slice(2);
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
      args[key] = value;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  return args;
}

function titleCase(id) {
  return id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function camelCase(id) {
  return id.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());
}

function pascalCase(id) {
  return id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function normalizeRoute(route) {
  if (!route) return null;
  const trimmed = route.trim();
  if (trimmed === "/") return "/";
  return "/" + trimmed.replace(/^\/+/, "").replace(/\/+$/, "");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function brickSource(kind, id, pascal, camel, route) {
  if (kind === "app") {
    return `"use client";

import ShellHeader, { type ShellNavLink } from "@/components/shell/ShellHeader";
import { useLang } from "@/i18n/LanguageProvider";

export default function ${pascal}Module() {
  const { t } = useLang();
  const links: ShellNavLink[] = [
    { href: "/", label: t("menu.home") },
    { href: "/pricing", label: t("menu.pricing") },
    { href: "${route}", label: t("modules.${camel}Title") },
  ];
  return (
    <div className="crystal-page">
      <ShellHeader
        variant="platform"
        links={links}
        navLabel={t("common.primaryNav")}
        brandSub={t("common.brandTag")}
      />
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <h1 className="text-3xl font-black tracking-tight text-ink">
          {t("modules.${camel}Title")}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
          {t("modules.${camel}Body")}
        </p>
      </main>
    </div>
  );
}
`;
  }
  return `"use client";

import { useLang } from "@/i18n/LanguageProvider";

export default function ${pascal}Module() {
  const { t } = useLang();
  return (
    <section className="glass-panel rounded-3xl p-6">
      <h2 className="text-lg font-extrabold text-ink">{t("modules.${camel}Title")}</h2>
      <p className="mt-2 text-sm text-ink-soft">{t("modules.${camel}Body")}</p>
    </section>
  );
}
`;
}

function skeletonCopy(locale, title) {
  if (locale === "zh") {
    return { title: `${title}（待翻译）`, body: `${title} 积木骨架，请在各词典文件中替换这段文案。` };
  }
  if (locale === "zh-HK") {
    return { title: `${title}（待翻譯）`, body: `${title} 積木骨架，請在各詞典檔案中替換這段文案。` };
  }
  return { title, body: `${title} brick skeleton. Replace this copy in the locale files.` };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: node tools/scaffold-brick.mjs --kind brick|app --id <kebab-case> [--route </path>] [--dry-run]");
    return;
  }

  const root = path.resolve(args.root || process.cwd());
  const kind = args.kind;
  const id = args.id;
  if (!["brick", "app"].includes(kind)) throw new Error("--kind must be brick or app");
  if (!id || !ID_RE.test(id)) throw new Error("--id must match ^[a-z][a-z0-9-]{2,40}$");

  const route = normalizeRoute(args.route || (kind === "app" ? `/${id}` : null));
  if (kind === "app") {
    if (!route || route === "/" || !ROUTE_RE.test(route)) {
      throw new Error("--route must be a safe path such as /report-studio");
    }
  } else if (route && (route === "/" || !ROUTE_RE.test(route))) {
    throw new Error("--route must be a safe path such as /promo-banner");
  }

  const title = (args.title || titleCase(id)).trim();
  if (!title) throw new Error("--title cannot be empty");
  const camel = camelCase(id);
  const pascal = pascalCase(id);
  const upper = id.toUpperCase().replace(/-/g, "_");

  const bricksFile = path.join(root, "src/config/bricks/bricks.json");
  const indexFile = path.join(root, "src/config/plugins/plugin-index.json");
  const localesDir = path.join(root, "src/i18n/locales");
  const enFile = path.join(localesDir, "en.json");
  const zhFile = path.join(localesDir, "zh.json");
  for (const file of [bricksFile, indexFile, enFile, zhFile]) {
    if (!fs.existsSync(file)) throw new Error(`Missing expected file: ${path.relative(root, file)}`);
  }
  const localeFiles = fs
    .readdirSync(localesDir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => path.join(localesDir, name));

  const bricks = readJson(bricksFile);
  const index = readJson(indexFile);
  const locales = new Map(localeFiles.map((file) => [file, readJson(file)]));
  const en = locales.get(enFile);
  if (!Array.isArray(bricks)) throw new Error("bricks.json must be an array");
  if (!Array.isArray(index.plugins)) throw new Error("plugin-index.json plugins must be an array");
  if (bricks.some((brick) => brick.id === id)) throw new Error(`Brick id already exists: ${id}`);
  for (const [file, dict] of locales) {
    if (!dict.modules || typeof dict.modules !== "object" || Array.isArray(dict.modules)) {
      throw new Error(`${path.basename(file)} must contain a modules object`);
    }
    if (`${camel}Title` in dict.modules || `${camel}Body` in dict.modules) {
      throw new Error(`Dictionary keys already exist for: ${camel}`);
    }
  }

  const modulePath = `src/modules/${id}/index.tsx`;
  const moduleFile = path.join(root, modulePath);
  const appRoutePath = route ? route.replace(/^\//, "") : "";
  const pageRel = kind === "app" ? `src/app/${appRoutePath}/page.tsx` : null;
  const pageFile = pageRel ? path.join(root, pageRel) : null;

  if (fs.existsSync(moduleFile)) throw new Error(`Module already exists: ${modulePath}`);
  if (pageFile && fs.existsSync(pageFile)) throw new Error(`Page already exists: ${pageRel}`);

  const mounts =
    kind === "app"
      ? [{ slot: "route", path: route }]
      : [{ slot: "home.tile", position: 90, planned: true }];

  const isolation = {
    cross_imports: false,
    provider_secrets_in_app: false,
    separate_balance: false,
    host_imports_allowed: ["@/i18n/LanguageProvider"],
  };

  const brick = {
    schema: "008ai.brick/1",
    id,
    name: title,
    version: "0.1.0",
    tier: "ui-brick",
    status: "preview",
    owner: "platform",
    enabled: false,
    switch: { env: `BRICK_${upper}_ENABLED`, default: false, off_behavior: "hide-card-only" },
    location: { kind: "in-repo", path: modulePath },
    mounts,
    capabilities: [],
    billing: null,
    lifecycle: {},
    isolation,
    ui: {
      schema: "008ai.ui-brick/1",
      layer: "optional",
      data_sources: [],
      slots: ["content"],
      render_mode: "client",
      isolation,
    },
  };

  const plugin = {
    id,
    name: title,
    version: "0.1.0",
    tier: "ui-brick",
    status: "preview",
    owner: "platform",
    core: false,
    defaultEnabled: false,
    switchEnv: `${upper}_ENABLED`,
    legacySwitchEnv: `BRICK_${upper}_ENABLED`,
    envPrefix: `${upper}_`,
    module: false,
    mounts,
    entrypoint: kind === "app" ? route : modulePath,
    health: null,
    billing: null,
    upstream: null,
    storage: { database: "none", storagePrefix: null },
    source: { kind: "embedded", path: modulePath },
    notes: "Generated optional brick. Stays default-off until reviewed and enabled.",
    kind: "ui",
  };

  const enTitle = title;
  const enBody = `${title} brick skeleton. Replace this copy in each locale file.`;

  const plan = [];
  plan.push({ action: "write", file: modulePath });
  if (pageRel) plan.push({ action: "write", file: pageRel });
  plan.push({ action: "update", file: "src/config/bricks/bricks.json", detail: `add brick ${id}` });
  plan.push({ action: "update", file: "src/config/plugins/plugin-index.json", detail: `add plugin ${id}` });
  for (const file of localeFiles) {
    const rel = path.relative(root, file).split(path.sep).join("/");
    plan.push({ action: "update", file: rel, detail: `add modules.${camel}Title, modules.${camel}Body` });
  }
  const switcherRoute =
    kind === "app"
      ? { action: "update", file: "src/config/bricks/bricks.json + plugin-index.json", detail: `mount language-switcher on ${route}` }
      : null;

  console.log(`scaffold-brick ${args.dryRun ? "(dry run)" : ""}`);
  console.log(`kind=${kind} id=${id} route=${route ?? "(none)"} title="${title}"`);
  for (const step of plan) console.log(`  ${step.action.padEnd(6)} ${step.file}  ${step.detail ?? ""}`.trimEnd());
  if (switcherRoute) console.log(`  update ${switcherRoute.file}  ${switcherRoute.detail}`);

  if (args.dryRun) {
    console.log("");
    console.log("DRY RUN  no files written");
    return;
  }

  if (kind === "app") {
    const switcherBrick = bricks.find((item) => item.id === "language-switcher");
    const switcherPlugin = index.plugins.find((item) => item.id === "language-switcher");
    if (!switcherBrick || !switcherPlugin) {
      throw new Error("language-switcher must exist in both registries before scaffolding an app route");
    }
    if (!switcherBrick.mounts.some((m) => m.slot === "route" && m.path === route)) {
      switcherBrick.mounts.push({ slot: "route", path: route });
    }
    if (!switcherPlugin.mounts.some((m) => m.slot === "route" && m.path === route)) {
      switcherPlugin.mounts.push({ slot: "route", path: route });
    }
  }

  bricks.push(brick);
  index.plugins.push(plugin);
  en.modules[`${camel}Title`] = enTitle;
  en.modules[`${camel}Body`] = enBody;
  for (const [file, dict] of locales) {
    if (file === enFile) continue;
    const copy = skeletonCopy(path.basename(file, ".json"), title);
    dict.modules[`${camel}Title`] = copy.title;
    dict.modules[`${camel}Body`] = copy.body;
  }

  fs.mkdirSync(path.dirname(moduleFile), { recursive: true });
  fs.writeFileSync(moduleFile, brickSource(kind, id, pascal, camel, route), "utf8");
  if (pageFile && pageRel) {
    fs.mkdirSync(path.dirname(pageFile), { recursive: true });
    fs.writeFileSync(
      pageFile,
      `import ${pascal}Module from "@/modules/${id}";\n\nexport default function Page() {\n  return <${pascal}Module />;\n}\n`,
      "utf8"
    );
  }
  writeJson(bricksFile, bricks);
  writeJson(indexFile, index);
  for (const [file, dict] of locales) writeJson(file, dict);

  console.log("");
  console.log(`DONE  created ${modulePath}${pageRel ? ` and ${pageRel}` : ""}`);
  console.log("Next: review the generated files, then run check:i18n and check:contracts.");
}

try {
  main();
} catch (error) {
  console.error(`scaffold-brick failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
