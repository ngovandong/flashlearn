import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import { useSelector } from "react-redux";
import { selectToken } from "@app/store/authSlice";
import { userSettingService } from "@api-services/userSettingService";
import {
  DEFAULT_DESIGN,
  DEFAULT_MODE,
  DEFAULT_PALETTE,
  DEFAULT_SURFACE,
  SETTING_DESIGN_KEY,
  SETTING_MODE_KEY,
  SETTING_PALETTE_KEY,
  SETTING_SURFACE_KEY,
  getDesign,
  resolveDesign,
} from "@constants/themes";
import {
  applyTheme,
  buildMuiTheme,
  readStoredTheme,
  resolveMode,
  watchSystem,
  writeStoredTheme,
} from "@utils/themeController";

const AppThemeContext = createContext({
  mode: DEFAULT_MODE,
  palette: DEFAULT_PALETTE,
  surface: DEFAULT_SURFACE,
  design: DEFAULT_DESIGN,
  designMeta: getDesign(DEFAULT_DESIGN),
  resolvedMode: "light",
  setMode: () => {},
  setPalette: () => {},
  setSurface: () => {},
  setDesign: () => {},
});

export const useAppTheme = () => useContext(AppThemeContext);

export function AppThemeProvider({ children }) {
  const stored = readStoredTheme();
  const [mode, setModeState] = useState(stored.mode);
  const [palette, setPaletteState] = useState(stored.palette);
  const [surface, setSurfaceState] = useState(stored.surface);
  const [design, setDesignState] = useState(stored.design || DEFAULT_DESIGN);
  const token = useSelector(selectToken);
  const didLoadFromServer = useRef(false);

  // Materialize the theme into CSS variables whenever the selection changes.
  useEffect(() => {
    applyTheme(mode, palette, surface, design);
    writeStoredTheme(mode, palette, surface, design);
  }, [mode, palette, surface, design]);

  // Re-apply when the OS theme flips while in "system" mode.
  useEffect(() => {
    if (mode !== "system") return undefined;
    return watchSystem(() => applyTheme("system", palette, surface, design));
  }, [mode, palette, surface, design]);

  // Reconcile with the server copy once after authentication.
  useEffect(() => {
    if (!token) {
      didLoadFromServer.current = false;
      return undefined;
    }
    if (didLoadFromServer.current) return undefined;
    didLoadFromServer.current = true;
    let active = true;
    (async () => {
      const res = await userSettingService.getSettings();
      if (!active || res.error || !res.data) return;
      const serverMode = res.data[SETTING_MODE_KEY];
      const serverPalette = res.data[SETTING_PALETTE_KEY];
      const serverSurface = res.data[SETTING_SURFACE_KEY];
      const serverDesign = res.data[SETTING_DESIGN_KEY];
      if (serverMode) setModeState(serverMode);
      if (serverPalette) setPaletteState(serverPalette);
      if (serverSurface) setSurfaceState(serverSurface);
      if (serverDesign) setDesignState(resolveDesign(serverDesign));
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const persist = useCallback(
    (next) => {
      if (!token) return;
      userSettingService.updateSettings(next).catch(() => {});
    },
    [token]
  );

  const setMode = useCallback(
    (next) => {
      setModeState(next);
      persist({ [SETTING_MODE_KEY]: next });
    },
    [persist]
  );

  const setPalette = useCallback(
    (next) => {
      setPaletteState(next);
      persist({ [SETTING_PALETTE_KEY]: next });
    },
    [persist]
  );

  const setSurface = useCallback(
    (next) => {
      setSurfaceState(next);
      persist({ [SETTING_SURFACE_KEY]: next });
    },
    [persist]
  );

  const setDesign = useCallback(
    (next) => {
      const resolved = resolveDesign(next);
      setDesignState(resolved);
      persist({ [SETTING_DESIGN_KEY]: resolved });
    },
    [persist]
  );

  const muiTheme = useMemo(
    () => buildMuiTheme(mode, palette, design),
    [mode, palette, design]
  );

  const value = useMemo(
    () => ({
      mode,
      palette,
      surface,
      design,
      designMeta: getDesign(design),
      resolvedMode: resolveMode(mode),
      setMode,
      setPalette,
      setSurface,
      setDesign,
    }),
    [mode, palette, surface, design, setMode, setPalette, setSurface, setDesign]
  );

  return (
    <AppThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>{children}</MuiThemeProvider>
    </AppThemeContext.Provider>
  );
}
