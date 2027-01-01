import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PaperProvider } from "react-native-paper";
import { ThemeProvider as NavThemeProvider } from "expo-router";
import {
  DEFAULT_DESIGN,
  DEFAULT_MODE,
  DEFAULT_PALETTE,
  DEFAULT_SURFACE,
  getDesign,
  resolveDesign,
  resolveMode,
  resolveSurface,
  type DesignDefinition,
  type ThemeMode,
  type ThemeSurface,
} from "@flashlearn/core";
import { buildNavigationTheme, buildPaperTheme } from "@/theme/mapping";

const MODE_KEY = "fl_theme_mode";
const PALETTE_KEY = "fl_theme_palette";
const SURFACE_KEY = "fl_theme_surface";
const DESIGN_KEY = "fl_theme_design";

interface ThemeContextValue {
  mode: ThemeMode;
  palette: string;
  surface: ThemeSurface;
  design: string;
  designMeta: DesignDefinition;
  resolvedMode: "light" | "dark";
  setMode: (mode: ThemeMode) => void;
  setPalette: (palette: string) => void;
  setSurface: (surface: ThemeSurface) => void;
  setDesign: (design: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useAppTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return value;
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_MODE);
  const [palette, setPaletteState] = useState<string>(DEFAULT_PALETTE);
  const [surface, setSurfaceState] = useState<ThemeSurface>(DEFAULT_SURFACE);
  const [design, setDesignState] = useState<string>(DEFAULT_DESIGN);

  useEffect(() => {
    (async () => {
      const [storedMode, storedPalette, storedSurface, storedDesign] =
        await Promise.all([
          AsyncStorage.getItem(MODE_KEY),
          AsyncStorage.getItem(PALETTE_KEY),
          AsyncStorage.getItem(SURFACE_KEY),
          AsyncStorage.getItem(DESIGN_KEY),
        ]);
      if (storedMode) setModeState(storedMode as ThemeMode);
      if (storedPalette) setPaletteState(storedPalette);
      if (storedSurface) setSurfaceState(resolveSurface(storedSurface));
      if (storedDesign) setDesignState(resolveDesign(storedDesign));
    })();
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(MODE_KEY, next).catch(() => {});
  }, []);

  const setPalette = useCallback((next: string) => {
    setPaletteState(next);
    AsyncStorage.setItem(PALETTE_KEY, next).catch(() => {});
  }, []);

  const setSurface = useCallback((next: ThemeSurface) => {
    setSurfaceState(next);
    AsyncStorage.setItem(SURFACE_KEY, next).catch(() => {});
  }, []);

  const setDesign = useCallback((next: string) => {
    const resolved = resolveDesign(next);
    setDesignState(resolved);
    AsyncStorage.setItem(DESIGN_KEY, resolved).catch(() => {});
  }, []);

  const resolvedMode = resolveMode(mode, system === "dark");

  const paperTheme = useMemo(
    () => buildPaperTheme(palette, resolvedMode, design),
    [palette, resolvedMode, design]
  );
  const navTheme = useMemo(
    () => buildNavigationTheme(palette, resolvedMode, design),
    [palette, resolvedMode, design]
  );

  const value = useMemo(
    () => ({
      mode,
      palette,
      surface,
      design,
      designMeta: getDesign(design),
      resolvedMode,
      setMode,
      setPalette,
      setSurface,
      setDesign,
    }),
    [mode, palette, surface, design, resolvedMode, setMode, setPalette, setSurface, setDesign]
  );

  return (
    <ThemeContext.Provider value={value}>
      <PaperProvider theme={paperTheme}>
        <NavThemeProvider value={navTheme}>{children}</NavThemeProvider>
      </PaperProvider>
    </ThemeContext.Provider>
  );
}
