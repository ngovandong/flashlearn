import { PALETTES } from "@flashlearn/core";
import { computeVars } from "@utils/themeController";

/**
 * Classic design baseline. These snapshots were taken before the design-system
 * refactor; the Classic design must keep producing byte-identical CSS
 * variables for every palette / mode / surface combination.
 */
describe("computeVars (Classic baseline)", () => {
  test.each(PALETTES.map((p) => p.id))(
    "palette %s produces stable vars in light/dark x solid/glass",
    (paletteId) => {
      for (const mode of ["light", "dark"]) {
        for (const surface of ["solid", "glass"]) {
          const { resolved, vars } = computeVars(mode, paletteId, surface);
          expect(vars).toMatchSnapshot(`${mode}/${surface}`);
          expect(resolved).toBe(mode);
        }
      }
    }
  );

  test("midnight design uses its own colours and ignores palette/surface", () => {
    const dark = computeVars("dark", "emerald", "glass", "midnight");
    expect(dark.vars["--fl-primary"]).toBe("#f7f4ef");
    expect(dark.vars["--fl-bg"]).toBe("#101012");
    expect(dark.vars["--fl-btn-radius"]).toBe("999px");
    expect(dark.surface).toBe("solid");
    const light = computeVars("light", "emerald", "glass", "midnight");
    expect(light.vars["--fl-bg"]).toBe("#f7f4ef");
    expect(light.vars["--fl-primary"]).toBe("#171116");
  });

  test("sentry design uses its own colours and ignores palette/surface", () => {
    const dark = computeVars("dark", "emerald", "glass", "sentry");
    expect(dark.vars["--fl-primary"]).toBe("#ffffff");
    expect(dark.vars["--fl-bg"]).toBe("#1f1633");
    expect(dark.vars["--fl-btn-radius"]).toBe("0.5rem");
    expect(dark.surface).toBe("solid");
    const light = computeVars("light", "emerald", "glass", "sentry");
    expect(light.vars["--fl-bg"]).toBe("#ffffff");
    expect(light.vars["--fl-primary"]).toBe("#150f23");
    expect(light.vars["--fl-accent"]).toBe("#c2ef4e");
  });

  test("unknown design falls back to classic", () => {
    const a = computeVars("light", "indigo", "solid", "does-not-exist");
    expect(a.design.id).toBe("classic");
    expect(a.vars["--fl-primary"]).toBe("#4255ff");
  });

  test("unknown palette falls back to indigo", () => {
    const a = computeVars("light", "does-not-exist", "solid");
    const b = computeVars("light", "indigo", "solid");
    expect(a.vars).toEqual(b.vars);
  });
});
