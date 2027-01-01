/**
 * Design-system types.
 *
 * A "design" is a complete visual language: its own colours, fonts, type
 * scale, radii, spacing, shadows and component shapes. It is orthogonal to
 * the light/dark *mode* and (for designs that support it) to the user's
 * colour *palette* and surface *material* — exactly like mode/palette/surface
 * already were. Screens never branch on the active design; they consume the
 * resolved tokens from `resolveTheme()`.
 *
 * Web and native keep separate measurement scales because the original
 * Classic design already differed per platform (web radius 8/12/16/20 vs
 * mobile 10/14/20/28). Colours are shared.
 */
import type { Neutral, Palette, ThemeSurface } from "../theme";

export interface DesignSupport {
  /** The design takes the user's colour palette (Classic does, most token-fixed designs don't). */
  palettes: boolean;
  /** The design offers the solid / Liquid Glass surface choice. */
  surfaces: boolean;
}

/** Representative colours used to render a design-picker card. */
export interface DesignPreview {
  background: string;
  surface: string;
  accent: string;
}

/** Web measurements are CSS values (rem/px strings). */
export interface WebDesignScale {
  fontFamily: string;
  /** Optional serif display face (falls back to fontFamily). */
  fontFamilySerif?: string;
  fontFamilyMono: string;
  radii: { sm: string; md: string; lg: string; xl: string; pill: string };
  /** spacing[0] is $space-1 … spacing[7] is $space-8. */
  spacing: string[];
  shadows: { base: string; sm: string; md: string; lg: string; primary: string };
  /** Type scale in rem. Keys are px sizes at a 16px root (11px … 32px). */
  type: Record<string, string>;
  cardRadius: string;
  buttonRadius: string;
  buttonFontWeight: number;
  borderWidth: string;
}

/** Native measurements are raw React Native numbers. */
export interface NativeDesignScale {
  fontFamily?: string;
  fontFamilySerif?: string;
  radii: { sm: number; md: number; lg: number; xl: number; pill: number };
  spacing: { xs: number; sm: number; md: number; lg: number; xl: number };
  /** Type scale in px/pt. Keys mirror the web scale. */
  type: Record<string, number>;
  cardRadius: number;
  buttonRadius: number;
  buttonHeight: number;
  buttonFontWeight: "500" | "600" | "700" | "800";
  /** Android elevation for card / floating surfaces. */
  elevation: { card: number; strong: number };
}

export interface DesignDefinition {
  id: string;
  name: string;
  description: string;
  supports: DesignSupport;
  /** Representative colours for the design-picker card. */
  preview: DesignPreview;
  /**
   * Resolve the effective brand palette + neutrals for a mode. Classic reads
   * the shared catalog (palette × mode); token-fixed designs ignore
   * `paletteId` and return their own colours for the mode.
   */
  resolveColors: (
    mode: "light" | "dark",
    paletteId: string
  ) => { palette: Palette; neutral: Neutral };
  web: WebDesignScale;
  native: NativeDesignScale;
}

export interface DesignMeta {
  id: string;
  name: string;
  description: string;
  supports: DesignSupport;
  preview: DesignPreview;
}

export interface ResolveThemeOptions {
  designId?: string | null;
  /** "light" | "dark" | "system" */
  mode: string;
  paletteId?: string | null;
  surface?: string | null;
  /** Host OS preference, used when mode is "system". */
  prefersDark?: boolean;
}

export interface ResolvedTheme {
  design: DesignDefinition;
  /** Effective light/dark after resolving "system". */
  mode: "light" | "dark";
  palette: Palette;
  neutral: Neutral;
  preview: DesignPreview;
  /** Effective surface (forced to "solid" for designs without surfaces). */
  surface: ThemeSurface;
  web: WebDesignScale;
  native: NativeDesignScale;
}
