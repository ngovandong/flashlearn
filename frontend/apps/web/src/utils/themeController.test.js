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

  test("unknown palette falls back to indigo", () => {
    const a = computeVars("light", "does-not-exist", "solid");
    const b = computeVars("light", "indigo", "solid");
    expect(a.vars).toEqual(b.vars);
  });
});
