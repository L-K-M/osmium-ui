// @vitest-environment happy-dom
// Radio buttons are native inputs inside a label, like checkboxes:
// the browser keeps Tab, arrow keys within a name group and screen
// readers; trackHighlight gives the pressed look and setEnabled dims
// the wrapper. Layout and colours are checked in real browsers.
import { beforeEach, describe, expect, it } from "vitest";
import { setEnabled, trackHighlight } from "./controls.js";
import { CONTROL_SPRITES } from "./controlsprites.js";

const group = () => {
  const wrap = document.createElement("div");
  wrap.setAttribute("role", "radiogroup");
  wrap.setAttribute("aria-label", "Icon Size");
  wrap.innerHTML =
    '<label class="osm-radio"><input type="radio" name="size" value="small" checked> Small</label>' +
    '<label class="osm-radio"><input type="radio" name="size" value="large"> Large</label>';
  document.body.append(wrap);
  return wrap;
};

describe("radio button markup", () => {
  beforeEach(() => { document.body.textContent = ""; });

  it("uses native radio inputs in a named group", () => {
    const wrap = group();
    const inputs = Array.from(wrap.querySelectorAll<HTMLInputElement>("input"));
    expect(inputs.map((i) => i.type)).toEqual(["radio", "radio"]);
    expect(inputs.map((i) => i.name)).toEqual(["size", "size"]);
    expect(inputs.map((i) => i.checked)).toEqual([true, false]);
    // A label's click activates its input (native label association).
    const second = wrap.querySelectorAll("label")[1]!;
    expect(second.control).toBe(inputs[1]);
  });

  it("dims the whole radio with setEnabled", () => {
    const wrap = group();
    const input = wrap.querySelector("input")!;
    const label = wrap.querySelector("label")!;
    setEnabled(input, false);
    expect(input.disabled).toBe(true);
    expect(label.classList.contains("osm-disabled")).toBe(true);
    setEnabled(input, true);
    expect(input.disabled).toBe(false);
    expect(label.classList.contains("osm-disabled")).toBe(false);
  });

  it("tracks a pointer press and cancels it off the label", () => {
    const wrap = group();
    const label = wrap.querySelector("label")!;
    label.getBoundingClientRect = () => new DOMRect(0, 0, 80, 18);
    trackHighlight(label);
    const at = (type: string, x: number, y: number) =>
      label.dispatchEvent(new PointerEvent(type, {
        bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: y,
      }));
    at("pointerdown", 10, 8);
    expect(label.classList.contains("osm-pressed")).toBe(true);
    at("pointermove", 10, 30);
    expect(label.classList.contains("osm-pressed")).toBe(false);
    at("pointermove", 10, 8);
    expect(label.classList.contains("osm-pressed")).toBe(true);
    window.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, button: 0, pointerId: 1, clientX: 10, clientY: 8,
    }));
    expect(label.classList.contains("osm-pressed")).toBe(false);
  });
});

describe("radio button sprites", () => {
  it("are 12 x 12 grids for every state, drawn from the HIG", () => {
    for (const name of ["radio", "radio-on", "radio-pressed",
                        "radio-on-pressed", "radio-mixed",
                        "radio-mixed-pressed", "radio-dimmed",
                        "radio-on-dimmed", "radio-mixed-dimmed"]) {
      const rows = CONTROL_SPRITES[name]!;
      expect(rows, name).toHaveLength(12);
      expect(rows.every((r) => r.length === 12), name).toBe(true);
    }
    // The on state has a center mark the off state does not; dimmed
    // states use no black outline or white highlight.
    expect(CONTROL_SPRITES["radio-on"]![5]).not.toBe(
      CONTROL_SPRITES["radio"]![5]);
    expect(CONTROL_SPRITES["radio-dimmed"]!.join("")).not.toMatch(/[0f]/);
  });
});
