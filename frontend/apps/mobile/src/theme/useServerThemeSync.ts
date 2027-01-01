import { useEffect, useRef } from "react";
import {
  DEFAULT_DESIGN,
  DEFAULT_MODE,
  DEFAULT_PALETTE,
  DEFAULT_SURFACE,
  DESIGN_MAP,
  MODES,
  PALETTE_MAP,
  SURFACES,
  type ThemeMode,
  type ThemeSurface,
} from "@flashlearn/core";
import { userSettingsApi } from "@/api/services";
import { useAppSelector } from "@/store/hooks";
import { selectToken, selectUser } from "@/store/authSlice";
import { useAppTheme } from "@/theme/ThemeProvider";

const PENDING_USER = "__pending__";

/**
 * Loads the signed-in user's saved theme from the server once per user, so the
 * preference follows them across devices. Local AsyncStorage still provides
 * the instant, offline-first value; this reconciles it with the server.
 *
 * Keyed by user id rather than the access token: a token refresh mid-request
 * must not cancel the sync, and logging in as a different account in the same
 * process must not keep the previous account's synced theme. When the account
 * changes, settings the new account has never saved fall back to defaults
 * instead of inheriting the previous account's choices.
 */
export function useServerThemeSync() {
  const user = useAppSelector(selectUser);
  const token = useAppSelector(selectToken);
  const { setMode, setPalette, setSurface, setDesign } = useAppTheme();
  const syncedForRef = useRef<string | null>(null);
  const lastUserIdRef = useRef<string | null>(null);

  const userId = user?.id ?? (token ? PENDING_USER : null);

  useEffect(() => {
    if (!userId) {
      // Logged out: allow the next login to sync again. lastUserIdRef keeps
      // the previous account so a different next account counts as a switch.
      syncedForRef.current = null;
      return;
    }
    if (syncedForRef.current === userId) return;
    syncedForRef.current = userId;

    const isAccountSwitch =
      lastUserIdRef.current !== null &&
      lastUserIdRef.current !== PENDING_USER &&
      userId !== PENDING_USER &&
      lastUserIdRef.current !== userId;
    lastUserIdRef.current = userId;

    let cancelled = false;
    (async () => {
      try {
        const settings = await userSettingsApi.getSettings();
        if (cancelled || !settings) return;
        const mode = settings.theme_mode;
        const palette = settings.theme_palette;
        const surface = settings.theme_surface;
        const design = settings.theme_design;
        if (mode && MODES.includes(mode as ThemeMode)) {
          setMode(mode as ThemeMode);
        } else if (isAccountSwitch) {
          setMode(DEFAULT_MODE);
        }
        if (palette && PALETTE_MAP[palette]) {
          setPalette(palette);
        } else if (isAccountSwitch) {
          setPalette(DEFAULT_PALETTE);
        }
        if (surface && SURFACES.includes(surface as ThemeSurface)) {
          setSurface(surface as ThemeSurface);
        } else if (isAccountSwitch) {
          setSurface(DEFAULT_SURFACE);
        }
        if (design && DESIGN_MAP[design]) {
          setDesign(design);
        } else if (isAccountSwitch) {
          setDesign(DEFAULT_DESIGN);
        }
      } catch {
        // Non-fatal: fall back to the locally stored theme. Allow a retry.
        if (syncedForRef.current === userId) {
          syncedForRef.current = null;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, setMode, setPalette, setSurface, setDesign]);
}
