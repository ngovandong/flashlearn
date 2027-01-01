/**
 * "Midnight" — a token-fixed design adapted from the Suno analysis in
 * `frontend/docs/designs/suno.md` (getdesign.md). The analysed system is a
 * dark marketing/site language (ivory pill actions on a near-black canvas,
 * warm ink, editorial serif display type); it is translated here into app
 * tokens: the colours, pill buttons, radii and spacing carry over, type
 * sizes stay on the shared app scale, and a light mode is derived by
 * inverting the surfaces. Proprietary faces (Neue Montreal / Editorial New)
 * are substituted with the open Inter / Newsreader families.
 *
 * It does not support user palettes or Liquid Glass: its colours are fixed
 * per mode (`supports: { palettes: false, surfaces: false }`).
 */
import { darken, lighten, type Neutral, type Palette } from "../theme";
import type { DesignDefinition } from "./types";

const COVER_GRADIENT: [string, string] = ["#c2185b", "#880e4f"];

function paletteFor(mode: "light" | "dark"): Palette {
  if (mode === "dark") {
    const primary = "#f7f4ef"; // Ivory
    const accent = "#fd429c";
    const accent2 = "#fd9fcb";
    return {
      id: "midnight",
      name: "Midnight",
      category: "Design",
      primary,
      primaryDark: darken(primary, 0.1),
      primaryHover: darken(primary, 0.05),
      primarySoft: "#313032",
      onPrimary: "#101012",
      gradient: ["#f7f4ef", "#e9e2d2"],
      accent,
      accentStrong: "#e0227f",
      // Ink text on the pink fills needs the hover to stay light, not darker.
      accentHover: lighten(accent, 0.06),
      onAccent: "#101012",
      accentText: accent,
      accent2,
      accent2Strong: "#f97bb8",
      accent2Hover: lighten(accent2, 0.06),
      onAccent2: "#101012",
      accent2Text: accent2,
      coverGradient: COVER_GRADIENT,
      onCover: "#ffffff",
      logoRotate: 0,
    };
  }
  const primary = "#171116"; // Near-black plum (dark pill on ivory paper)
  const accent = "#fd429c";
  const accent2 = "#e64468";
  return {
    id: "midnight",
    name: "Midnight",
    category: "Design",
    primary,
    primaryDark: darken(primary, 0.1),
    primaryHover: lighten(primary, 0.22),
    primarySoft: "#e9e2d2",
    onPrimary: "#f7f4ef",
    gradient: ["#2b2438", "#171116"],
    accent,
    accentStrong: "#c2185b",
    accentHover: lighten(accent, 0.06),
    onAccent: "#171116",
    accentText: "#c2185b",
    accent2,
    accent2Strong: "#c93354",
    accent2Hover: lighten(accent2, 0.08),
    onAccent2: "#171116",
    accent2Text: "#c93354",
    coverGradient: COVER_GRADIENT,
    onCover: "#ffffff",
    logoRotate: 0,
  };
}

const DARK_NEUTRAL: Neutral = {
  bg: "#101012",
  surface: "#19191b",
  surface2: "#252529",
  text: "#f7f4ef",
  textMinor: "#c2c2c1",
  textMuted: "#a3a3a3",
  border: "#28282a",
  borderStrong: "#333335",
};

const LIGHT_NEUTRAL: Neutral = {
  bg: "#f7f4ef",
  surface: "#ffffff",
  surface2: "#f1ebdf",
  text: "#171116",
  textMinor: "#5f5a52",
  textMuted: "#6e695f",
  border: "#e6dfd0",
  borderStrong: "#d8d0bf",
};

const TYPE = {
  "11": "0.6875rem",
  "12": "0.75rem",
  "13": "0.8125rem",
  "14": "0.875rem",
  "15": "0.9375rem",
  "16": "1rem",
  "17": "1.0625rem",
  "18": "1.125rem",
  "20": "1.25rem",
  "22": "1.375rem",
  "24": "1.5rem",
  "28": "1.75rem",
  "32": "2rem",
};

const TYPE_PX: Record<string, number> = {
  "11": 11, "12": 12, "13": 13, "14": 14, "15": 15, "16": 16, "17": 17,
  "18": 18, "20": 20, "22": 22, "24": 24, "28": 28, "32": 32,
};

export const midnightDesign: DesignDefinition = {
  id: "midnight",
  name: "Midnight",
  description:
    "Near-black listening-room look: ivory pill buttons, warm neutrals and editorial serif headings.",
  supports: { palettes: false, surfaces: false },
  preview: { background: "#101012", surface: "#19191b", accent: "#fd429c" },
  resolveColors: (mode) => ({
    palette: paletteFor(mode),
    neutral: mode === "dark" ? DARK_NEUTRAL : LIGHT_NEUTRAL,
  }),
  web: {
    fontFamily: "Inter, Helvetica, sans-serif",
    fontFamilySerif: "Newsreader, Georgia, serif",
    fontFamilyMono: "ui-monospace, SFMono-Regular, Menlo, monospace",
    radii: {
      sm: "0.375rem",
      md: "0.75rem",
      lg: "1rem",
      xl: "1.5rem",
      pill: "999px",
    },
    spacing: ["0.25rem", "0.5rem", "0.75rem", "1rem", "1.25rem", "1.5rem", "2rem", "2.5rem"],
    shadows: {
      base: "0 0.125rem 0.5rem 0 rgba(16, 16, 18, 0.18)",
      sm: "0 1px 2px rgba(16, 16, 18, 0.06), 0 1px 3px rgba(16, 16, 18, 0.08)",
      md: "0 2px 6px rgba(16, 16, 18, 0.08), 0 6px 16px rgba(16, 16, 18, 0.1)",
      lg: "0 10px 30px rgba(16, 16, 18, 0.16)",
      primary: "0 6px 16px rgba(16, 16, 18, 0.28)",
    },
    type: TYPE,
    cardRadius: "1.25rem",
    buttonRadius: "999px",
    buttonFontWeight: 500,
    borderWidth: "1px",
  },
  native: {
    fontFamily: "Inter",
    fontFamilySerif: "Newsreader",
    radii: { sm: 6, md: 12, lg: 16, xl: 24, pill: 999 },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
    type: TYPE_PX,
    cardRadius: 24,
    buttonRadius: 999,
    buttonHeight: 52,
    buttonFontWeight: "500",
    elevation: { card: 2, strong: 6 },
  },
};
