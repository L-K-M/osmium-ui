// @vitest-environment happy-dom
// Mixed checkbox sprites: the measured frame with the HIG figure 2-8
// bar. Layout and colours are checked in real browsers.
import { describe, expect, it } from "vitest";
import { CONTROL_SPRITES } from "./controlsprites.js";

describe("mixed checkbox sprites", () => {
  it("are 14 x 12 grids with a centered bar", () => {
    for (const name of ["checkbox-mixed", "checkbox-mixed-pressed",
                        "checkbox-mixed-dimmed"]) {
      const rows = CONTROL_SPRITES[name]!;
      expect(rows, name).toHaveLength(12);
      expect(rows.every((r) => r.length === 14), name).toBe(true);
      // The bar is on rows 5 and 6, six pixels wide inside the box.
      expect(rows[5]!.slice(3, 9), name).toBe(
        name.endsWith("dimmed") ? "888888" : "000000");
      expect(rows[6]!.slice(3, 9), name).toBe(
        name.endsWith("dimmed") ? "888888" : "000000");
    }
    // The frame matches the measured checkbox frame in normal/dimmed.
    const plain = CONTROL_SPRITES["checkbox"]!;
    const mixed = CONTROL_SPRITES["checkbox-mixed"]!;
    expect(mixed[0]).toBe(plain[0]);
    expect(mixed[11]).toBe(plain[11]);
    expect(CONTROL_SPRITES["checkbox-mixed-dimmed"]!.join(""))
      .not.toMatch(/[0f]/);
  });
});
