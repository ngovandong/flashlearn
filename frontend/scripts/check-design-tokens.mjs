#!/usr/bin/env node
/**
 * Design-token guardrail (`npm run lint:design`).
 *
 * Fails when UI code bypasses the design system:
 *  - Web SCSS/JS: hardcoded hex colours, hardcoded white text/fills, raw
 *    numeric rgba() colours, font-sizes that should be $fs-* type tokens,
 *    raw border-radius values.
 *  - Mobile: inline (non-StyleSheet) numeric fontSize/borderRadius and
 *    hardcoded hex colours (white included — use onPrimary/onAccent tokens;
 *    white is only allowed per-file for text over images/scrims and on
 *    fixed-hue tiles). Static `StyleSheet.create` blocks at module scope
 *    cannot read tokens, so their numeric values are not checked — new code
 *    should put token values inline instead.
 *
 * Intentional exceptions are documented inline below (token definitions,
 * artwork, game scenes, chart series, semantic values, image scrims). Keep
 * the list short and per-file.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const violations = [];

function walk(dir, exts) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (["node_modules", "dist", "build", ".expo"].includes(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => name.endsWith(e))) out.push(full);
  }
  return out;
}

function fail(file, line, rule, detail) {
  violations.push(`${relative(FRONTEND, file)}:${line} [${rule}] ${detail}`);
}

function linesOf(file) {
  return readFileSync(file, "utf8").split("\n");
}

// Neutral shadow/scrim rgba prefixes + semantic soft tints that may stay raw.
const ALLOWED_RGBA_PREFIXES = [
  "0, 0, 0", // scrims/shadows
  "255, 255, 255", // white overlays
  "40, 46, 62", // classic neutral shadow tint
  "15, 17, 23", // tour spotlight scrim
  "46, 158, 107", // semantic success soft (revise)
  "255, 120, 115", // semantic error soft (revise)
  "224, 33, 138", // assistant aura glow (aiAssistant)
  "89, 232, 181", // semantic success tint (competition)
  "255, 196, 0", "160, 170, 185", "205, 127, 50", // competition medal/timer colours
  "255, 60, 60", // competition damage flash
  "15, 18, 28", "20, 22, 30", // drawer/history scrims
  "15, 15, 15", // inset ring shadow
];

function checkRgba(file, lineNo, text) {
  for (const m of text.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
    const prefix = `${m[1]}, ${m[2]}, ${m[3]}`;
    if (!ALLOWED_RGBA_PREFIXES.includes(prefix)) {
      fail(file, lineNo, "rgba", `raw rgba(${prefix}, ...) — use a design token`);
    }
  }
}

/* ------------------------------- Web SCSS ------------------------------- */

const TYPE_SCALE = [11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32];
const SCSS_SKIP_FILES = new Set([
  "apps/web/src/styles/sass/base/_theme_vars.scss", // token fallbacks
  "apps/web/src/styles/sass/base/_variables.scss", // semantic definitions
  "apps/web/src/styles/sass/base/_glass.scss", // material definition (color-mix endpoints)
]);
const SCSS_ALLOWED_HEX = new Set([
  "#2e385614", // learn-screen one-off shadow tint
  "#0d1030", // competition scene backdrop (artwork)
]);
// Files allowed a literal white `color:` (text/icon over an image scrim or
// game-scene backdrop, where a theme token cannot guarantee contrast).
const SCSS_WHITE_COLOR_EXCEPTIONS = new Set([
  "apps/web/src/styles/sass/components/home/_term_manager.scss", // remove-photo icon on dark image scrim
  "apps/web/src/styles/sass/components/home/_competition.scss", // blaster label on game-scene backdrop
]);
const RADIUS_EXCEPTIONS = new Set([
  "2px", "3px", "4px", "5px", "6px", "10px", // micro radii (inputs, dots, tiles)
  "0.2rem", "0.3rem", "0.6rem", "1.5rem", "2rem", "4rem", // hero/pill-adjacent one-offs
  "50%", // circles
]);

for (const file of walk(join(FRONTEND, "apps/web/src/styles/sass"), [".scss"])) {
  const rel = relative(FRONTEND, file);
  if (SCSS_SKIP_FILES.has(rel)) continue;
  linesOf(file).forEach((text, i) => {
    const line = i + 1;
    for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      if (!SCSS_ALLOWED_HEX.has(m[0].toLowerCase())) {
        fail(file, line, "hex", `${m[0]} — use a theme/design token`);
      }
    }
    checkRgba(file, line, text);
    if (
      !SCSS_WHITE_COLOR_EXCEPTIONS.has(rel) &&
      /(^|\s)color:\s*(white\b|#fff\b|#ffffff\b|rgba\(\s*255,\s*255,\s*255)/.test(text)
    ) {
      fail(file, line, "white-color", "hardcoded white text colour — use $on-primary / $on-cover / a text token");
    }
    for (const m of text.matchAll(/font-size:\s*([\d.]+)(rem|px)/g)) {
      const px = m[2] === "rem" ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
      const nearest = Math.min(...TYPE_SCALE.map((s) => Math.abs(s - px)));
      if (px >= 10.5 && px <= 32 && nearest <= 1) {
        fail(file, line, "font-size", `${m[0]} — use the nearest $fs-* token`);
      }
    }
    for (const m of text.matchAll(/border-radius:\s*([\d.]+(?:rem|px)|50%)/g)) {
      if (!RADIUS_EXCEPTIONS.has(m[1])) {
        fail(file, line, "border-radius", `${m[1]} — use a $radius-* token (or add a documented exception)`);
      }
    }
  });
}

/* -------------------------------- Web JS -------------------------------- */

const WEB_JS_SKIP = [
  "apps/web/src/utils/themeController.js", // token materialization (+ glass)
  "apps/web/src/components/dragonAvatar.js", // mascot artwork
];
const WEB_JS_ALLOWED_HEX = new Set(["#ffd700"]); // star gold
// Per-file white exceptions: solid white text on the (design-independent)
// error fill, where the on-primary token would be ink in dark designs.
const WEB_JS_ALLOWED_HEX_BY_FILE = new Map([
  ["apps/web/src/pages/home/deckDetail/footerButtons.js", new Set(["#ffffff"])],
  ["apps/web/src/components/ui/Button.js", new Set(["#ffffff"])],
]);

for (const file of walk(join(FRONTEND, "apps/web/src"), [".js"])) {
  const rel = relative(FRONTEND, file);
  if (rel.includes("__snapshots__") || rel.endsWith(".test.js")) continue;
  if (WEB_JS_SKIP.includes(rel)) continue;
  if (rel.includes("/competition/games/") || rel.includes("/competition/three/")) continue; // game artwork
  const allowedHex = new Set([
    ...WEB_JS_ALLOWED_HEX,
    ...(WEB_JS_ALLOWED_HEX_BY_FILE.get(rel) ?? []),
  ]);
  linesOf(file).forEach((text, i) => {
    for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      if (!allowedHex.has(m[0].toLowerCase())) {
        fail(file, i + 1, "hex", `${m[0]} — use a var(--fl-*) token`);
      }
    }
    if (/(color|backgroundColor|background|borderColor)\s*:\s*["']white["']/.test(text)) {
      fail(file, i + 1, "white", 'hardcoded "white" — use a var(--fl-*) token');
    }
    checkRgba(file, i + 1, text);
  });
}

/* -------------------------------- Mobile -------------------------------- */

const MOBILE_SKIP_FILES = new Set([
  "apps/mobile/src/theme/tokens.ts", // token/feature-hue definitions
  "apps/mobile/src/theme/mapping.ts", // semantic error definition
  "apps/mobile/src/features/assistant/DragonAvatar.tsx", // mascot artwork
  "apps/mobile/src/features/assistant/DragonFab.tsx", // assistant artwork colours
]);
// Per-file hex exceptions (values kept raw on purpose).
const MOBILE_ALLOWED_HEX_BY_FILE = new Map([
  // Speaking-coach chart series colours (per-metric data colours).
  ["apps/mobile/app/(app)/speaking/[id].tsx", new Set(["#8b5cf6", "#06b6d4", "#f59e0b", "#10b981"])],
  // White text over image scrims / fixed-hue avatar colours (not theme fills).
  ["apps/mobile/app/(app)/courses/[courseSlug]/[lessonId].tsx", new Set(["#fff", "#ffffff"])],
  // White icon on solid (fixed-hue) feature tiles.
  ["apps/mobile/src/components/ui/FeatureTile.tsx", new Set(["#ffffff"])],
]);
const MOBILE_ALLOWED_HEX = new Set([
  "#2fbf71", // online status dot in a static stylesheet
  "#000000", // image caption scrim
  "#f5a623", // star gold
]);

const mobileFiles = [
  ...walk(join(FRONTEND, "apps/mobile/app"), [".ts", ".tsx"]),
  ...walk(join(FRONTEND, "apps/mobile/src"), [".ts", ".tsx"]),
];
for (const file of mobileFiles) {
  const rel = relative(FRONTEND, file);
  if (rel.includes("__tests__")) continue;
  if (MOBILE_SKIP_FILES.has(rel)) continue;
  if (rel.includes("/competition/games/") || rel.includes("/competition/three/")) continue; // game artwork
  const text = readFileSync(file, "utf8");
  const cut = text.indexOf("StyleSheet.create");
  const inlineRegion = cut >= 0 ? text.slice(0, cut) : text;
  inlineRegion.split("\n").forEach((lineText, i) => {
    if (/fontSize:\s*\d/.test(lineText)) {
      fail(file, i + 1, "fontSize", "inline numeric fontSize — use t.type[...] (see src/theme/tokens.ts)");
    }
    if (/borderRadius:\s*\d/.test(lineText)) {
      fail(file, i + 1, "borderRadius", "inline numeric borderRadius — use t.radii.* / t.cardRadius");
    }
  });
  const allowed = new Set([
    ...MOBILE_ALLOWED_HEX,
    ...(MOBILE_ALLOWED_HEX_BY_FILE.get(rel) ?? []),
  ]);
  text.split("\n").forEach((lineText, i) => {
    for (const m of lineText.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      if (!allowed.has(m[0].toLowerCase())) {
        fail(file, i + 1, "hex", `${m[0]} — use tokens (t.neutral/t.palette/t.semantic)`);
      }
    }
    if (/(color|backgroundColor)\s*:\s*["']white["']/.test(lineText)) {
      fail(file, i + 1, "white", 'hardcoded "white" — use onPrimary/onAccent tokens');
    }
  });
}

/* -------------------------------- Report -------------------------------- */

if (violations.length > 0) {
  console.error(`\nDesign-token violations (${violations.length}):\n`);
  for (const v of violations) console.error(`  ${v}`);
  console.error("\nSee frontend/docs/designs/suno.md + packages/core/src/design/ for the token model.");
  process.exit(1);
}
console.log("lint:design — all UI values go through design tokens ✓");
