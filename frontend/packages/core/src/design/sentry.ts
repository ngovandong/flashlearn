/**
 * "Sentry" — a token-fixed design adapted from the Sentry analysis in
 * `frontend/docs/designs/sentry.md` (getdesign.md). The analysed system is a
 * developer-tools language built on two polarities: a deep violet midnight
 * canvas (dark mode here) with electric lime accents for hero/product
 * surfaces, and a white canvas with ink-violet type (light mode) for dense
 * content. Colours, radii (8px buttons, 12px cards) and shadows follow the
 * spec; type sizes stay on the shared app scale because the analysed
 * display sizes are marketing sizes. The proprietary Sentry Display face is
 * substituted with Space Grotesk — the substitute the spec itself
 * suggests — carried in the `fontFamilySerif` (display face) slot; UI type
 * is Rubik, which the spec ships as the open face.
 *
 * It does not support user palettes or Liquid Glass: its colours are fixed
 * per mode (`supports: { palettes: false, surfaces: false }`).
 */
import { darken, lighten, type Neutral, type Palette } from "../theme";
import type { DesignDefinition } from "./types";

const COVER_GRADIENT: [string, string] = ["#5b2ee5", "#371a7a"];

function paletteFor(mode: "light" | "dark"): Palette {
  if (mode === "dark") {
    // On the violet canvas the primary action inverts: white fill, ink type
    // (the spec's button-inverted). Lime is the signature accent — fills and
    // highlights only; ink-on-lime chips keep the spec's contrast pairing.
    const primary = "#ffffff";
    const accent = "#c2ef4e";
    const accent2 = "#fa7faa";
    return {
      id: "sentry",
      name: "Sentry",
      category: "Design",
      primary,
      primaryDark: darken(primary, 0.1),
      primaryHover: darken(primary, 0.06),
      primarySoft: "#352a57",
      onPrimary: "#1f1633",
      gradient: ["#ffffff", "#efefef"],
      accent,
      accentStrong: "#9ccc2e",
      accentHover: darken(accent, 0.12),
      onAccent: "#1f1633",
      accentText: accent,
      accent2,
      accent2Strong: "#f0568f",
      accent2Hover: darken(accent2, 0.12),
      onAccent2: "#1f1633",
      accent2Text: accent2,
      coverGradient: COVER_GRADIENT,
      onCover: "#ffffff",
      logoRotate: 0,
    };
  }
  // On white the primary is the near-black violet (button-primary).
  const primary = "#150f23";
  const accent = "#c2ef4e";
  const accent2 = "#fa7faa";
  return {
    id: "sentry",
    name: "Sentry",
    category: "Design",
    primary,
    primaryDark: darken(primary, 0.15),
    primaryHover: lighten(primary, 0.18),
    primarySoft: "#e9e6f2",
    onPrimary: "#ffffff",
    gradient: ["#1f1633", "#150f23"],
    accent,
    // Lime/pink as *text* on white needs the deepened variants to pass AA.
    accentStrong: "#55750c",
    accentHover: darken(accent, 0.12),
    onAccent: "#1f1633",
    accentText: "#55750c",
    accent2,
    accent2Strong: "#c2185b",
    accent2Hover: darken(accent2, 0.12),
    onAccent2: "#1f1633",
    accent2Text: "#c2185b",
    coverGradient: COVER_GRADIENT,
    onCover: "#ffffff",
    logoRotate: 0,
  };
}

// Dark canvas #1f1633 with night #150f23 cards (deeper than the canvas, per
// spec) and hairline-violet borders. Text steps are the spec's on-dark
// whites flattened to solids (muted = rgba(255,255,255,0.72) over canvas).
const DARK_NEUTRAL: Neutral = {
  bg: "#1f1633",
  surface: "#150f23",
  surface2: "#2b2144",
  text: "#ffffff",
  textMinor: "#c0bec6",
  textMuted: "#a8a2ba",
  border: "#362d59",
  borderStrong: "#4a3f73",
};

// Light canvas: white with hairline-cloud card borders, ink-violet type.
const LIGHT_NEUTRAL: Neutral = {
  bg: "#ffffff",
  surface: "#ffffff",
  surface2: "#f0f0f0",
  text: "#1f1633",
  textMinor: "#5f5878",
  textMuted: "#716982",
  border: "#e5e7eb",
  borderStrong: "#cfcfdb",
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

export const sentryDesign: DesignDefinition = {
  id: "sentry",
  name: "Sentry",
  description:
    "Deep violet midnight with electric lime accents and Rubik type — the developer-console look.",
  supports: { palettes: false, surfaces: false },
  preview: { background: "#1f1633", surface: "#150f23", accent: "#c2ef4e" },
  resolveColors: (mode) => ({
    palette: paletteFor(mode),
    neutral: mode === "dark" ? DARK_NEUTRAL : LIGHT_NEUTRAL,
  }),
  web: {
    fontFamily: "Rubik, -apple-system, system-ui, 'Segoe UI', Helvetica, Arial, sans-serif",
    // Display face slot (chunky sans, not a serif — see header comment).
    fontFamilySerif: "'Space Grotesk', Rubik, sans-serif",
    fontFamilyMono: "Monaco, Menlo, 'Ubuntu Mono', ui-monospace, monospace",
    radii: {
      sm: "0.375rem",
      md: "0.5rem",
      lg: "0.625rem",
      xl: "0.75rem",
      pill: "999px",
    },
    spacing: ["0.25rem", "0.5rem", "0.75rem", "1rem", "1.25rem", "1.5rem", "2rem", "2.5rem"],
    shadows: {
      base: "0 0.125rem 0.5rem 0 rgba(21, 15, 35, 0.18)",
      sm: "0 2px 8px 0 rgba(0, 0, 0, 0.08)",
      md: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
      lg: "0 0.5rem 1.5rem 0 rgba(0, 0, 0, 0.18), 0 10px 15px -3px rgba(0, 0, 0, 0.1)",
      primary: "0 6px 16px 0 rgba(21, 15, 35, 0.35)",
    },
    type: TYPE,
    cardRadius: "0.75rem",
    buttonRadius: "0.5rem",
    buttonFontWeight: 700,
    borderWidth: "1px",
  },
  native: {
    fontFamily: "Rubik",
    fontFamilySerif: "Space Grotesk",
    radii: { sm: 6, md: 8, lg: 10, xl: 12, pill: 999 },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
    type: TYPE_PX,
    cardRadius: 12,
    buttonRadius: 8,
    buttonHeight: 48,
    buttonFontWeight: "700",
    elevation: { card: 1, strong: 3 },
  },
};
