/**
 * The original FlashLearn design, expressed as tokens.
 *
 * Colours come from the existing catalog in `../theme` (NEUTRALS × PALETTES)
 * so Classic rendering is unchanged. Web measurements reproduce the values
 * that used to be hardcoded in `base/_variables.scss`; native measurements
 * reproduce the values that used to live in the mobile `tokens.ts`.
 */
import { NEUTRALS, getPalette } from "../theme";
import type { DesignDefinition } from "./types";

export const classicDesign: DesignDefinition = {
  id: "classic",
  name: "Classic",
  description: "The original FlashLearn look — colour palettes and Liquid Glass included.",
  supports: { palettes: true, surfaces: true },
  preview: { background: "#f6f7fb", surface: "#ffffff", accent: "#4255ff" },
  resolveColors: (mode, paletteId) => ({
    palette: getPalette(paletteId ?? ""),
    neutral: NEUTRALS[mode],
  }),
  web: {
    fontFamily: "san-fran, Helvetica, sans-serif",
    fontFamilyMono: "ui-monospace, SFMono-Regular, Menlo, monospace",
    radii: {
      sm: "0.5rem",
      md: "0.75rem",
      lg: "1rem",
      xl: "1.25rem",
      pill: "999px",
    },
    spacing: ["0.25rem", "0.5rem", "0.75rem", "1rem", "1.5rem", "2rem", "2.5rem", "3rem"],
    shadows: {
      base: "0 0.125rem 0.5rem 0 #30354514",
      sm: "0 1px 2px rgba(40, 46, 62, 0.04), 0 1px 3px rgba(40, 46, 62, 0.06)",
      md: "0 2px 6px rgba(40, 46, 62, 0.06), 0 6px 16px rgba(40, 46, 62, 0.08)",
      lg: "0 10px 30px rgba(40, 46, 62, 0.12)",
      primary: "0 6px 16px rgba(var(--fl-primary-rgb), 0.28)",
    },
    // One token per px size so migrated text moves by at most 1px.
    type: {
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
    },
    cardRadius: "0.75rem",
    buttonRadius: "0.5rem",
    buttonFontWeight: 600,
    borderWidth: "1px",
  },
  native: {
    radii: { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
    type: {
      "11": 11,
      "12": 12,
      "13": 13,
      "14": 14,
      "15": 15,
      "16": 16,
      "17": 17,
      "18": 18,
      "20": 20,
      "22": 22,
      "24": 24,
      "28": 28,
      "32": 32,
    },
    cardRadius: 20,
    buttonRadius: 999,
    buttonHeight: 52,
    buttonFontWeight: "800",
    elevation: { card: 3, strong: 8 },
  },
};
