// @vitest-environment happy-dom
// Control states that depend on wrappers and labels: setEnabled marks
// a slider's captions as well as its box, and the dimmed slider tick
// sprite exists. Layout and colours are checked in real browsers.
import { beforeEach, describe, expect, it } from "vitest";
import { setEnabled } from "./controls.js";
import { CONTROL_SPRITES } from "./controlsprites.js";

describe("setEnabled on a slider", () => {
  beforeEach(() => { document.body.textContent = ""; });

  it("marks the slider, its title label and its .osm-slider-group", () => {
    document.body.innerHTML =
      '<div class="osm-slider-group">' +
      '<label for="vol">Volume</label>' +
      '<div class="osm-slider">' +
      '<input id="vol" type="range" min="0" max="100" value="50">' +
      '</div><div class="ends"><span>Soft</span><span>Loud</span></div></div>';
    const input = document.getElementById("vol") as HTMLInputElement;
    const label = document.querySelector("label")!;
    const group = document.querySelector(".osm-slider-group")!;
    const box = document.querySelector(".osm-slider")!;
    setEnabled(input, false);
    expect(input.disabled).toBe(true);
    expect(box.classList.contains("osm-disabled")).toBe(true);
    expect(label.classList.contains("osm-disabled")).toBe(true);
    expect(group.classList.contains("osm-disabled")).toBe(true);
    setEnabled(input, true);
    expect(input.disabled).toBe(false);
    expect(box.classList.contains("osm-disabled")).toBe(false);
    expect(label.classList.contains("osm-disabled")).toBe(false);
    expect(group.classList.contains("osm-disabled")).toBe(false);
  });

  it("still marks a checkbox's label wrapper", () => {
    document.body.innerHTML =
      '<label class="osm-checkbox"><input id="snd" type="checkbox"> Sound</label>';
    const input = document.getElementById("snd") as HTMLInputElement;
    const box = input.closest("label")!;
    setEnabled(input, false);
    expect(input.disabled).toBe(true);
    expect(box.classList.contains("osm-disabled")).toBe(true);
    setEnabled(input, true);
    expect(box.classList.contains("osm-disabled")).toBe(false);
  });
});

describe("dimmed slider ticks", () => {
  it("are a 25px tile of the dimmed palette, without full-strength ink", () => {
    const rows = CONTROL_SPRITES["slider-ticks-dimmed"]!;
    expect(rows).toHaveLength(8);
    expect(rows.every((r) => r.length === 25)).toBe(true);
    // Same tick shape as the measured ticks, remapped to 88/dd.
    const normal = CONTROL_SPRITES["slider-ticks"]!;
    expect(rows.map((r) => r.replace(/[d8]/g, "x")))
      .toEqual(normal.map((r) => r.replace(/[f08]/g, "x")));
    expect(rows.join("")).not.toMatch(/[0f]/);
  });
});
