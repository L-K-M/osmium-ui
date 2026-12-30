// @vitest-environment happy-dom
// fitButton's title placement when a caller fixes a width narrower
// than the title. happy-dom has no canvas metrics; the stub gives
// every character an 8px advance. Real browsers reject a negative
// padding, so the clamp keeps the inset in padding plus text-indent.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fitButton } from "./controls.js";

const stubMetrics = () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    font: "",
    measureText: (text: string) => ({ width: text.length * 8 }),
  } as unknown as CanvasRenderingContext2D);
};

const button = (cls: string, text: string, width?: number) => {
  const b = document.createElement("button");
  b.className = cls;
  b.textContent = text;
  if (width !== undefined) b.dataset["width"] = String(width);
  document.body.append(b);
  return b;
};

describe("fitButton", () => {
  beforeEach(() => {
    document.body.textContent = "";
    vi.restoreAllMocks();
    stubMetrics();
  });

  it("centers a title on a whole pixel", () => {
    const b = button("osm-button", "OK");
    fitButton(b);
    // 59px wide, "OK" 16px: floor((59 - 16) / 2) = 21 from the left;
    // the 4px border is the content box's left edge.
    expect(b.style.width).toBe("59px");
    expect(b.style.paddingLeft).toBe("17px");
    expect(b.style.textIndent).toBe("0px");
  });

  it("keeps a fixed narrow button's title inside its ring", () => {
    const b = button("osm-button osm-default", "A very long title", 59);
    fitButton(b);
    expect(b.style.width).toBe("65px"); // 59 + two 3px ring sides
    expect(parseFloat(b.style.paddingLeft)).toBeGreaterThanOrEqual(0);
    // The 7px border plus 0 padding plus -4px indent puts the title
    // at the ring's inner edge (3px), not 4px further right.
    expect(parseFloat(b.style.paddingLeft) +
           parseFloat(b.style.textIndent)).toBe(-4);
  });

  it("shifts a plain fixed narrow button the same way", () => {
    const b = button("osm-button", "A very long title", 40);
    fitButton(b);
    expect(b.style.width).toBe("40px");
    expect(parseFloat(b.style.paddingLeft)).toBeGreaterThanOrEqual(0);
    expect(parseFloat(b.style.paddingLeft) +
           parseFloat(b.style.textIndent)).toBe(-4);
  });
});
