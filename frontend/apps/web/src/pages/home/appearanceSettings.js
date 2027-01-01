import React, { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
} from "@mui/material";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import SettingsBrightnessOutlinedIcon from "@mui/icons-material/SettingsBrightnessOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { useSelector } from "react-redux";
import { useAppTheme } from "@app/themeContext";
import { selectUser } from "@app/store/authSlice";
import { userSettingService } from "@api-services/userSettingService";
import { getFirstError } from "@utils/errorHandler";
import { CATEGORY_ORDER, DESIGN_META, PALETTE_CATEGORIES, SURFACE_META } from "@constants/themes";

const MODE_OPTIONS = [
  { id: "light", label: "Light", Icon: LightModeOutlinedIcon },
  { id: "dark", label: "Dark", Icon: DarkModeOutlinedIcon },
  { id: "system", label: "System", Icon: SettingsBrightnessOutlinedIcon },
];

function SurfaceOption({ meta, selected, onSelect }) {
  // Design options carry representative colours; surface options keep the
  // gradient scene that the SCSS classes (--solid / --glass) style.
  const preview = meta.preview;
  return (
    <button
      type="button"
      className={`surface-option surface-option--${meta.id}${
        selected ? " surface-option--active" : ""
      }`}
      onClick={() => onSelect(meta.id)}
      aria-pressed={selected}
    >
      <span
        className="surface-option__preview"
        aria-hidden="true"
        style={preview ? { background: preview.background } : undefined}
      >
        <span
          className="surface-option__pane"
          style={
            preview
              ? {
                  background: preview.accent,
                  top: "0.35rem",
                  left: "0.35rem",
                  width: "55%",
                  height: "1.1rem",
                }
              : undefined
          }
        />
        <span
          className="surface-option__pane surface-option__pane--front"
          style={preview ? { background: preview.surface } : undefined}
        />
      </span>
      <span className="surface-option__text">
        <span className="surface-option__name">
          {meta.name}
          {selected && <CheckRoundedIcon fontSize="small" />}
        </span>
        <span className="surface-option__desc">{meta.description}</span>
      </span>
    </button>
  );
}

function PaletteSwatch({ palette, selected, onSelect }) {
  const [from, to] = palette.gradient;
  return (
    <button
      type="button"
      className={`palette-swatch${selected ? " palette-swatch--selected" : ""}`}
      onClick={() => onSelect(palette.id)}
      aria-pressed={selected}
      aria-label={palette.name}
    >
      <span
        className="palette-swatch__chip"
        style={{ backgroundImage: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` }}
      >
        {selected && <CheckRoundedIcon fontSize="small" />}
      </span>
      <span className="palette-swatch__name">{palette.name}</span>
    </button>
  );
}

function AppearanceSettings() {
  const { mode, palette, surface, design, designMeta, setMode, setPalette, setSurface, setDesign } =
    useAppTheme();
  const currentUser = useSelector(selectUser);
  const isAdmin = !!currentUser?.is_superuser;
  const hidesPaletteOrSurface = !designMeta.supports.palettes || !designMeta.supports.surfaces;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [banner, setBanner] = useState(null);

  // Admin-only: push the appearance selected above to every user. The server
  // queues a background job (202), so this resolves as soon as the job is
  // queued rather than waiting for the whole user base to be updated.
  const handleApplyToAllUsers = async () => {
    setConfirmOpen(false);
    setApplying(true);
    const res = await userSettingService.applyThemeToAllUsers({
      theme_design: design,
      theme_mode: mode,
      theme_palette: palette,
      theme_surface: surface,
    });
    setApplying(false);
    if (!res.error) {
      const total = res.data?.total_users;
      setBanner({
        severity: "success",
        message: total
          ? `Applying this theme to all ${total} users in the background. It may take a moment to reach everyone.`
          : "Applying this theme to all users in the background.",
      });
    } else {
      setBanner({ severity: "error", message: getFirstError(res.error) });
    }
  };

  return (
    <div className="settings-card appearance-card" data-tour="settings-appearance">
      <h5 className="settings-section-title">Appearance</h5>

      <div className="settings-field">
        <label>Design</label>
        <small className="appearance-hint">
          Pick a whole design system — colours, shapes and type. Classic keeps your palettes and
          Liquid Glass; other designs use their own fixed colours.
        </small>
        <div className="surface-options">
          {DESIGN_META.map((meta) => (
            <SurfaceOption
              key={meta.id}
              meta={meta}
              selected={design === meta.id}
              onSelect={setDesign}
            />
          ))}
        </div>
      </div>

      <hr className="settings-divider" />

      <div className="settings-field">
        <label>Color mode</label>
        <small className="appearance-hint">
          Choose Light or Dark, or follow your device settings.
        </small>
        <div className="mode-options">
          {MODE_OPTIONS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`mode-option${mode === id ? " mode-option--active" : ""}`}
              onClick={() => setMode(id)}
              aria-pressed={mode === id}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {designMeta.supports.surfaces ? (
        <>
          <hr className="settings-divider" />

          <div className="settings-field">
            <label>Surface style</label>
            <small className="appearance-hint">
              Choose the material of cards, bars and menus. Liquid Glass turns them translucent and
              frosted, like iOS.
            </small>
            <div className="surface-options">
              {SURFACE_META.map((meta) => (
                <SurfaceOption
                  key={meta.id}
                  meta={meta}
                  selected={surface === meta.id}
                  onSelect={setSurface}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      {designMeta.supports.palettes ? (
        <>
          <hr className="settings-divider" />

          <div className="settings-field">
            <label>Color theme</label>
            <small className="appearance-hint">
              Pick an accent palette — it applies across the whole app instantly.
            </small>

            {CATEGORY_ORDER.map((category) => (
              <div key={category} className="palette-group">
                <div className="palette-group__title">{category}</div>
                <div className="palette-grid">
                  {(PALETTE_CATEGORIES[category] || []).map((p) => (
                    <PaletteSwatch
                      key={p.id}
                      palette={p}
                      selected={palette === p.id}
                      onSelect={setPalette}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {isAdmin ? (
        <>
          <hr className="settings-divider" />

          <div className="settings-field admin-theme-override">
            <label>Admin override</label>
            <small className="appearance-hint">
              Apply the appearance selected above to every user. This runs in the background, so
              it can reach a large user base without timing out. Users can change their own
              appearance afterwards.
            </small>
            <button
              type="button"
              className="admin-theme-override__btn"
              onClick={() => setConfirmOpen(true)}
              disabled={applying}
            >
              {applying ? "Queuing…" : "Apply this theme to all users"}
            </button>
          </div>
        </>
      ) : null}

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Apply this theme to all users?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This overwrites the design, color mode, palette, and surface of every user with the
            appearance you have selected above. It runs in the background — users will pick up the
            new theme the next time they load the app.
            {hidesPaletteOrSurface
              ? " This also replaces each user's saved Classic color theme and surface style with yours."
              : ""}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleApplyToAllUsers} autoFocus>
            Apply to all users
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        open={banner != null}
        autoHideDuration={6000}
        onClose={() => setBanner(null)}
      >
        {banner ? (
          <Alert onClose={() => setBanner(null)} severity={banner.severity}>
            {banner.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </div>
  );
}

export default AppearanceSettings;
