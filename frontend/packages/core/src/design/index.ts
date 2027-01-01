/**
 * Design registry — the single place designs are listed.
 *
 * To add a design: create `<id>.ts` exporting a `DesignDefinition`, add it to
 * `DESIGNS` below, and (if it uses webfonts) load its fonts in each app.
 * No screen code changes.
 */
import {
  DEFAULT_DESIGN,
  resolveSurface,
  type ThemeSurface,
} from "../theme";
import { classicDesign } from "./classic";
import { midnightDesign } from "./midnight";
import { sentryDesign } from "./sentry";
import type {
  DesignDefinition,
  DesignMeta,
  DesignPreview,
  ResolveThemeOptions,
  ResolvedTheme,
} from "./types";

export type {
  DesignDefinition,
  DesignMeta,
  DesignPreview,
  DesignSupport,
  NativeDesignScale,
  ResolveThemeOptions,
  ResolvedTheme,
  WebDesignScale,
} from "./types";

export { classicDesign } from "./classic";
export { midnightDesign } from "./midnight";
export { sentryDesign } from "./sentry";

export const DESIGNS: DesignDefinition[] = [classicDesign, midnightDesign, sentryDesign];

export const DESIGN_MAP: Record<string, DesignDefinition> = DESIGNS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<string, DesignDefinition>
);

export const DESIGN_META: DesignMeta[] = DESIGNS.map((d) => ({
  id: d.id,
  name: d.name,
  description: d.description,
  supports: d.supports,
  preview: d.preview,
}));

export function getDesign(id: string | null | undefined): DesignDefinition {
  return (id && DESIGN_MAP[id]) || DESIGN_MAP[DEFAULT_DESIGN];
}

export function resolveDesign(id: string | null | undefined): string {
  return getDesign(id).id;
}

/**
 * Resolve a full theme selection (design × mode × palette × surface) into
 * concrete tokens. Designs that don't support palettes ignore `paletteId`;
 * designs that don't support surfaces always resolve to "solid". The user's
 * saved palette/surface are untouched, so switching back restores them.
 */
export function resolveTheme(opts: ResolveThemeOptions): ResolvedTheme {
  const design = getDesign(opts.designId);
  const mode: "light" | "dark" =
    opts.mode === "light" || opts.mode === "dark"
      ? opts.mode
      : opts.prefersDark
        ? "dark"
        : "light";
  const { palette, neutral } = design.resolveColors(mode, opts.paletteId ?? "");
  const surface: ThemeSurface = design.supports.surfaces
    ? resolveSurface(opts.surface)
    : "solid";
  return {
    design,
    mode,
    palette,
    neutral,
    preview: design.preview,
    surface,
    web: design.web,
    native: design.native,
  };
}
