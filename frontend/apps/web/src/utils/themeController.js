import { createTheme } from "@mui/material";
import {
  NOTE_COLORS,
  resolveNoteColor,
  resolveNoteHighlight,
} from "@flashlearn/core";
import {
  DEFAULT_DESIGN,
  DEFAULT_MODE,
  DEFAULT_PALETTE,
  DEFAULT_SURFACE,
  THEME_STORAGE_KEY,
  getSemanticText,
  resolveDesign,
  resolveTheme,
  rgbTriplet,
  resolveSurface,
} from "@constants/themes";

/** Resolve "system" to a concrete "light" | "dark" using the OS preference. */
export function resolveMode(mode) {
  if (mode === "system") {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return "light";
  }
  return mode === "dark" ? "dark" : "light";
}

/** Design scale (radius/spacing/shadow/type/font) as CSS custom properties. */
function designScaleVars(web) {
  const vars = {
    "--fl-font-sans": web.fontFamily,
    "--fl-font-serif": web.fontFamilySerif || web.fontFamily,
    "--fl-font-mono": web.fontFamilyMono,
    "--fl-radius-sm": web.radii.sm,
    "--fl-radius-md": web.radii.md,
    "--fl-radius-lg": web.radii.lg,
    "--fl-radius-xl": web.radii.xl,
    "--fl-radius-pill": web.radii.pill,
    "--fl-shadow": web.shadows.base,
    "--fl-shadow-sm": web.shadows.sm,
    "--fl-shadow-md": web.shadows.md,
    "--fl-shadow-lg": web.shadows.lg,
    "--fl-shadow-primary": web.shadows.primary,
    "--fl-card-radius": web.cardRadius,
    "--fl-btn-radius": web.buttonRadius,
    "--fl-btn-weight": String(web.buttonFontWeight),
    "--fl-border-width": web.borderWidth,
  };
  web.spacing.forEach((value, i) => {
    vars[`--fl-space-${i + 1}`] = value;
  });
  Object.entries(web.type).forEach(([px, value]) => {
    vars[`--fl-type-${px}`] = value;
  });
  return vars;
}

function remToPx(value) {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return 4;
  return String(value).includes("rem") ? n * 16 : n;
}

/**
 * Translucent "Liquid Glass" overrides for the neutral surface tokens + the
 * frost/shadow vars the `card` mixin reads. Because the base neutrals are
 * written inline on `:root`, these overrides must also be produced here (an
 * inline value can't be beaten by a stylesheet rule).
 */
function glassVars(resolved) {
  if (resolved === "dark") {
    return {
      // Barely-there tint — the heavy blur behind carries the look, iOS-style.
      "--fl-surface": "rgba(40, 46, 60, 0.28)",
      "--fl-surface-2": "rgba(50, 57, 74, 0.20)",
      "--fl-border": "rgba(255, 255, 255, 0.18)",
      "--fl-border-strong": "rgba(255, 255, 255, 0.28)",
      "--fl-glass-backdrop": "saturate(190%) blur(32px)",
      // Bright specular rim (top edge + full-perimeter hairline) + float shadow.
      "--fl-card-shadow":
        "inset 0 1.5px 1px rgba(255, 255, 255, 0.28), inset 0 0 0 1px rgba(255, 255, 255, 0.10), inset 0 -14px 26px rgba(255, 255, 255, 0.04), 0 16px 44px rgba(0, 0, 0, 0.52)",
    };
  }
  return {
    "--fl-surface": "rgba(255, 255, 255, 0.20)",
    "--fl-surface-2": "rgba(255, 255, 255, 0.12)",
    "--fl-border": "rgba(255, 255, 255, 0.55)",
    "--fl-border-strong": "rgba(255, 255, 255, 0.75)",
    "--fl-glass-backdrop": "saturate(190%) blur(32px)",
    "--fl-card-shadow":
      "inset 0 1.5px 1px rgba(255, 255, 255, 0.95), inset 0 0 0 1px rgba(255, 255, 255, 0.45), inset 0 -14px 26px rgba(255, 255, 255, 0.18), 0 16px 44px rgba(15, 23, 42, 0.20)",
  };
}

/**
 * Text/highlight colors for study notes, keyed by palette name.
 *
 * Notes store a color *name* rather than a CSS value so the same document reads
 * correctly in both modes; the hues themselves live in `@flashlearn/core` so the
 * Expo app resolves the identical set.
 */
function noteVars(resolved) {
  return NOTE_COLORS.reduce(
    (vars, color) => ({
      ...vars,
      [`--fl-note-${color}`]: resolveNoteColor(color, resolved),
      [`--fl-note-${color}-wash`]: resolveNoteHighlight(color, resolved),
    }),
    {}
  );
}

/** Compute the full set of CSS custom property values for a theme selection. */
export function computeVars(mode, paletteId, surface, designId) {
  const resolved = resolveMode(mode);
  const theme = resolveTheme({
    designId,
    mode,
    paletteId,
    surface,
    prefersDark: resolved === "dark",
  });
  const { palette, neutral } = theme;
  const glass = theme.surface === "glass";
  const semanticText = getSemanticText(resolved);

  const base = {
      "--fl-primary": palette.primary,
      "--fl-primary-rgb": rgbTriplet(palette.primary),
      "--fl-primary-dark": palette.primaryDark,
      "--fl-primary-hover": palette.primaryHover,
      "--fl-primary-soft": palette.primarySoft,
      "--fl-on-primary": palette.onPrimary,
      "--fl-gradient": `linear-gradient(135deg, ${palette.gradient[0]} 0%, ${palette.gradient[1]} 100%)`,

      // Harmonious accent group (secondary + tertiary).
      "--fl-accent": palette.accent,
      "--fl-accent-rgb": rgbTriplet(palette.accent),
      "--fl-accent-strong": palette.accentStrong,
      "--fl-accent-hover": palette.accentHover,
      "--fl-accent-2": palette.accent2,
      "--fl-accent-2-rgb": rgbTriplet(palette.accent2),
      "--fl-accent-2-strong": palette.accent2Strong,
      "--fl-accent-2-hover": palette.accent2Hover,
      "--fl-on-accent": palette.onAccent,
      "--fl-on-accent-2": palette.onAccent2,
      "--fl-accent-text": palette.accentText,
      "--fl-accent-2-text": palette.accent2Text,
      "--fl-cover-gradient": `linear-gradient(135deg, ${palette.coverGradient[0]} 0%, ${palette.coverGradient[1]} 100%)`,
      "--fl-on-cover": palette.onCover,

      // Logo hue rotation so the brand mark matches the active palette.
      "--fl-logo-rotate": `${palette.logoRotate}deg`,

      // Static semantic colours (correct/wrong feedback never re-themes).
      "--fl-error": "#ff7873",
      "--fl-error-rgb": "255, 120, 115",
      "--fl-error-text": semanticText.error,
      "--fl-error-fill": "#d32f2f",
      "--fl-error-fill-hover": "#b71c1c",
      "--fl-success": "#59e8b5",
      "--fl-success-text": semanticText.success,
      "--fl-warning": "#ff9800",
      "--fl-warning-text": semanticText.warning,

      "--fl-bg": neutral.bg,
      "--fl-surface": neutral.surface,
      "--fl-surface-2": neutral.surface2,
      // Always-opaque surface, even in Liquid Glass (glassVars below only
      // overrides --fl-surface/-2). Floating overlays that sit over a dim or
      // arbitrary backdrop — e.g. the onboarding tour tooltip — must use this
      // so their text keeps the contrast it was designed for.
      "--fl-surface-solid": neutral.surface,
      "--fl-text": neutral.text,
      "--fl-text-minor": neutral.textMinor,
      "--fl-text-muted": neutral.textMuted,
      "--fl-border": neutral.border,
      "--fl-border-strong": neutral.borderStrong,

      // Solid defaults for the glass-aware card vars; overridden below in glass.
      "--fl-glass-backdrop": "none",
      "--fl-card-shadow": theme.web.shadows.sm,

      ...designScaleVars(theme.web),
      ...noteVars(resolved),
  };

  const vars = glass ? { ...base, ...glassVars(resolved) } : base;

  return { resolved, palette, neutral, glass, vars, design: theme.design, surface: theme.surface };
}

/** Write the theme to the document root so the whole UI re-themes instantly. */
export function applyTheme(mode, paletteId, surface, designId) {
  if (typeof document === "undefined") return;
  const { resolved, vars, design, surface: effectiveSurface } = computeVars(
    mode,
    paletteId,
    surface,
    designId
  );
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value));
  root.dataset.theme = resolved;
  root.dataset.design = design.id;
  // The surface material (solid | glass) is a global attribute the SCSS keys off
  // to swap every surface between opaque and the translucent "Liquid Glass" look.
  root.dataset.material = effectiveSurface;
  root.style.colorScheme = resolved;
}

/** Build a MUI theme that matches the active palette + mode + design. */
export function buildMuiTheme(mode, paletteId, designId) {
  const resolved = resolveMode(mode);
  const theme = resolveTheme({
    designId,
    mode,
    paletteId,
    prefersDark: resolved === "dark",
  });
  const { palette, neutral } = theme;

  // Classic keeps the exact MUI defaults it has always had; other designs
  // drive shape/typography/component radii from their tokens.
  const designOverrides =
    theme.design.id === "classic"
      ? {}
      : {
          shape: { borderRadius: remToPx(theme.web.radii.md) },
          typography: {
            fontFamily: theme.web.fontFamily,
            ...(theme.web.fontFamilySerif
              ? {
                  h1: { fontFamily: theme.web.fontFamilySerif },
                  h2: { fontFamily: theme.web.fontFamilySerif },
                  h3: { fontFamily: theme.web.fontFamilySerif },
                  h4: { fontFamily: theme.web.fontFamilySerif },
                  h5: { fontFamily: theme.web.fontFamilySerif },
                }
              : {}),
          },
          components: {
            MuiButton: {
              styleOverrides: {
                root: {
                  borderRadius: remToPx(theme.web.buttonRadius),
                  fontWeight: theme.web.buttonFontWeight,
                  textTransform: "none",
                },
              },
            },
            MuiCard: {
              styleOverrides: {
                root: { borderRadius: remToPx(theme.web.cardRadius) },
              },
            },
            MuiPaper: {
              styleOverrides: {
                // `rounded` only: the full-width AppBar and Drawers use the
                // square `root` variant and must not get card corners.
                rounded: { borderRadius: remToPx(theme.web.cardRadius) },
              },
            },
            MuiChip: {
              styleOverrides: {
                root: { borderRadius: remToPx(theme.web.radii.pill) },
              },
            },
            MuiOutlinedInput: {
              styleOverrides: {
                root: { borderRadius: remToPx(theme.web.radii.md) },
              },
            },
          },
        };

  return createTheme({
    ...designOverrides,
    palette: {
      mode: resolved,
      primary: { main: palette.primary, contrastText: palette.onPrimary },
      purple: { main: palette.primary, contrastText: palette.onPrimary },
      white: {
        main: neutral.surface,
        dark: palette.primary,
        contrastText: neutral.text,
      },
      yellow: { main: palette.accent2 },
      grey: { main: "#ccc" },
      blue: { main: palette.accent, light: "#ffffff", contrastText: "#ffffff" },
      background: { default: neutral.bg, paper: neutral.surface },
      text: { primary: neutral.text, secondary: neutral.textMinor },
      divider: neutral.border,
    },
  });
}

/* --------------------------------------------------------------- persistence */

export function readStoredTheme() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode || DEFAULT_MODE,
        palette: parsed.palette || DEFAULT_PALETTE,
        surface: resolveSurface(parsed.surface),
        design: resolveDesign(parsed.design),
      };
    }
  } catch {
    /* ignore malformed cache */
  }
  return {
    mode: DEFAULT_MODE,
    palette: DEFAULT_PALETTE,
    surface: DEFAULT_SURFACE,
    design: DEFAULT_DESIGN,
  };
}

export function writeStoredTheme(mode, palette, surface, design) {
  try {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({
        mode,
        palette,
        surface: resolveSurface(surface),
        design: resolveDesign(design),
      })
    );
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

/** Subscribe to OS color-scheme changes. Returns an unsubscribe function. */
export function watchSystem(callback) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => callback();
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
