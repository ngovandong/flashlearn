import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import {
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavDefaultTheme,
} from "expo-router";
import { getDesign, resolveTheme } from "@flashlearn/core";

const SEMANTIC_ERROR = "#e5484d";
type NavigationTheme = typeof NavDefaultTheme;

/**
 * Map the resolved design (palette + mode + design) onto a React Native
 * Paper MD3 theme. Pure function so it can be unit-tested without native code.
 * Omitting `designId` keeps the original Classic behaviour.
 */
export function buildPaperTheme(
  paletteId: string,
  resolvedMode: "light" | "dark",
  designId?: string
): MD3Theme {
  const { palette, neutral: n } = resolveTheme({
    designId,
    mode: resolvedMode,
    paletteId,
    prefersDark: resolvedMode === "dark",
  });
  const base = resolvedMode === "dark" ? MD3DarkTheme : MD3LightTheme;
  const design = getDesign(designId);
  const sans = design.native.fontFamily;
  const serif = design.native.fontFamilySerif;
  const fonts = sans
    ? Object.fromEntries(
        Object.entries(base.fonts).map(([key, value]) => [
          key,
          {
            ...value,
            fontFamily:
              serif && /^(display|headline)/.test(key) ? serif : sans,
          },
        ])
      ) as typeof base.fonts
    : base.fonts;

  return {
    ...base,
    fonts,
    colors: {
      ...base.colors,
      primary: palette.primary,
      onPrimary: palette.onPrimary,
      primaryContainer: palette.primarySoft,
      onPrimaryContainer: palette.primaryDark,
      secondary: palette.accent,
      onSecondary: palette.onAccent,
      secondaryContainer: palette.primarySoft,
      onSecondaryContainer: n.text,
      tertiary: palette.accent2,
      background: n.bg,
      surface: n.surface,
      surfaceVariant: n.surface2,
      onSurface: n.text,
      onSurfaceVariant: n.textMinor,
      onBackground: n.text,
      outline: n.borderStrong,
      outlineVariant: n.border,
      error: SEMANTIC_ERROR,
    },
  };
}

/** Matching React Navigation theme so headers/tab bars follow the design. */
export function buildNavigationTheme(
  paletteId: string,
  resolvedMode: "light" | "dark",
  designId?: string
): NavigationTheme {
  const { palette, neutral: n } = resolveTheme({
    designId,
    mode: resolvedMode,
    paletteId,
    prefersDark: resolvedMode === "dark",
  });
  const base = resolvedMode === "dark" ? NavDarkTheme : NavDefaultTheme;

  return {
    ...base,
    dark: resolvedMode === "dark",
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: n.bg,
      card: n.surface,
      text: n.text,
      border: n.border,
      notification: palette.accent,
    },
  };
}
