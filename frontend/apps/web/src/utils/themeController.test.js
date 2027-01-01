import { PALETTES } from "@flashlearn/core";
import { computeVars } from "@utils/themeController";

/**
 * Classic design baseline. These snapshots were taken before the design-system
 * refactor; the Classic design must keep producing byte-identical CSS
 * variables for every palette / mode / surface combination.
 */
describe("computeVars (Classic baseline)", () => {
  test.each(PALETTES.map((p) => p.id))(
    "palette %s produces stable vars in light/dark x solid/glass",
    (paletteId) => {
      for (const mode of ["light", "dark"]) {
        for (const surface of ["solid", "glass"]) {
          const { resolved, vars } = computeVars(mode, paletteId, surface);
          expect(vars).toMatchSnapshot(`${mode}/${surface}`);
          expect(resolved).toBe(mode);
        }
      }
    }
  );

  test("midnight design uses its own colours and ignores palette/surface", () => {
    const dark = computeVars("dark", "emerald", "glass", "midnight");
    expect(dark.vars["--fl-primary"]).toBe("#f7f4ef");
    expect(dark.vars["--fl-bg"]).toBe("#101012");
    expect(dark.vars["--fl-btn-radius"]).toBe("999px");
    expect(dark.surface).toBe("solid");
    const light = computeVars("light", "emerald", "glass", "midnight");
    expect(light.vars["--fl-bg"]).toBe("#f7f4ef");
    expect(light.vars["--fl-primary"]).toBe("#171116");
  });

  test("sentry design uses its own colours and ignores palette/surface", () => {
    const dark = computeVars("dark", "emerald", "glass", "sentry");
    expect(dark.vars["--fl-primary"]).toBe("#ffffff");
    expect(dark.vars["--fl-bg"]).toBe("#1f1633");
    expect(dark.vars["--fl-btn-radius"]).toBe("0.5rem");
    expect(dark.surface).toBe("solid");
    const light = computeVars("light", "emerald", "glass", "sentry");
    expect(light.vars["--fl-bg"]).toBe("#ffffff");
    expect(light.vars["--fl-primary"]).toBe("#150f23");
    expect(light.vars["--fl-accent"]).toBe("#c2ef4e");
  });

  test("unknown design falls back to classic", () => {
    const a = computeVars("light", "indigo", "solid", "does-not-exist");
    expect(a.design.id).toBe("classic");
    expect(a.vars["--fl-primary"]).toBe("#4255ff");
  });

  test("unknown palette falls back to indigo", () => {
    const a = computeVars("light", "does-not-exist", "solid");
    const b = computeVars("light", "indigo", "solid");
    expect(a.vars).toEqual(b.vars);
  });
});

/* ------------------------------------------------------------------ */
/* Contrast: text placed on theme fills/surfaces must stay readable   */
/* in every design x mode. Classic accent *text* is exempt (it keeps  */
/* its pre-refactor colours); everything else must pass.              */
/* ------------------------------------------------------------------ */

function parseColor(value) {
  const v = value.trim();
  if (v.startsWith("rgba")) {
    const parts = v.slice(5, -1).split(",").map((p) => parseFloat(p));
    return { rgb: parts.slice(0, 3), a: parts[3] ?? 1 };
  }
  let hex = v.replace("#", "");
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  const num = parseInt(hex, 16);
  return { rgb: [(num >> 16) & 255, (num >> 8) & 255, num & 255], a: 1 };
}

function luminance([r, g, b]) {
  const lin = (channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast of fg over bg (fg alpha-blended onto bg first). */
function contrast(fgValue, bgValue) {
  const fg = parseColor(fgValue);
  const bg = parseColor(bgValue);
  const blended = fg.rgb.map((c, i) => c * fg.a + bg.rgb[i] * (1 - fg.a));
  const l1 = luminance(blended);
  const l2 = luminance(bg.rgb);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe("theme contrast (all designs x modes)", () => {
  const DESIGNS = ["classic", "midnight", "sentry"];

  test.each(DESIGNS.flatMap((d) => ["light", "dark"].map((m) => [d, m])))(
    "%s/%s: on-colours and semantic text pass AA",
    (design, mode) => {
      const { vars } = computeVars(mode, "indigo", "solid", design);
      const surfaces = [vars["--fl-surface"], vars["--fl-bg"]];

      // Filled buttons/controls: text on primary/accent fills, rest + hover.
      expect(contrast(vars["--fl-on-primary"], vars["--fl-primary"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(vars["--fl-on-primary"], vars["--fl-primary-dark"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(vars["--fl-on-accent"], vars["--fl-accent"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(vars["--fl-on-accent"], vars["--fl-accent-hover"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(vars["--fl-on-accent-2"], vars["--fl-accent-2"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(vars["--fl-on-accent-2"], vars["--fl-accent-2-hover"])).toBeGreaterThanOrEqual(4.5);

      // Semantic text and white text on the error fill.
      for (const surface of surfaces) {
        expect(contrast(vars["--fl-error-text"], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(vars["--fl-success-text"], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(vars["--fl-warning-text"], surface)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast("#ffffff", vars["--fl-error-fill"])).toBeGreaterThanOrEqual(4.5);

      // Course-cover icons (large glyphs) need at least 3:1 on both stops.
      const coverStops = vars["--fl-cover-gradient"].match(/#[0-9a-f]{6}/gi);
      for (const stop of coverStops) {
        expect(contrast(vars["--fl-on-cover"], stop)).toBeGreaterThanOrEqual(3);
      }

      // Accent-coloured *text* (token-fixed designs only; Classic keeps its
      // historic accent-text colours).
      if (design !== "classic") {
        for (const surface of surfaces) {
          expect(contrast(vars["--fl-accent-text"], surface)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(vars["--fl-accent-2-text"], surface)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  );
});
