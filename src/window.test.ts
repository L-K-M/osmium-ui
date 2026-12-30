// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountWindow, titleLayout, titleLeft } from "./window.js";

describe("titleLayout", () => {
  const measured = [[416, 77, 169], [396, 77, 159], [442, 106, 168],
                    [478, 130, 174], [492, 56, 218]] as const;

  it("keeps the Window Manager's centering for measured titles", () => {
    for (const [w, t, x] of measured) {
      expect(titleLayout(w, t, true))
        .toEqual({ x, width: t, maxWidth: null });
      expect(x).toBe(titleLeft(w, t));
    }
  });

  it("keeps a title clear of the boxes when it only needs nudging", () => {
    // 236px in 300: centering would end at 268, under the zoom box at 267.
    expect(titleLayout(300, 236, true))
      .toEqual({ x: 27, width: 236, maxWidth: null });
    expect(titleLayout(300, 242, true))
      .toEqual({ x: 21, width: 242, maxWidth: null });
  });

  it("cuts a long title to the space between the boxes", () => {
    // 300 wide with a zoom box: clear from 21 to 263, 242px.
    expect(titleLayout(300, 514, true))
      .toEqual({ x: 21, width: 242, maxWidth: 242 });
    // A 248px fallback width (foreign text) in 300 is cut by 6px.
    expect(titleLayout(300, 248, true))
      .toEqual({ x: 21, width: 242, maxWidth: 242 });
  });

  it("leaves room for just the collapse box without a zoom box", () => {
    // 120 wide, no zoom: 21..99, 78px; with zoom: 21..83, 62px.
    expect(titleLayout(120, 116, false))
      .toEqual({ x: 21, width: 78, maxWidth: 78 });
    expect(titleLayout(120, 116, true))
      .toEqual({ x: 21, width: 62, maxWidth: 62 });
  });

  it("gives an empty title width 0 at the center", () => {
    expect(titleLayout(300, 0, true))
      .toEqual({ x: 150, width: 0, maxWidth: null });
    expect(titleLayout(300, 0, false))
      .toEqual({ x: 150, width: 0, maxWidth: null });
  });

  it("hides a title when even 1px would overlap a box", () => {
    // 54 and 56 wide with zoom: the box region leaves no room at all.
    expect(titleLayout(54, 25, true))
      .toEqual({ x: 21, width: 0, maxWidth: 0 });
    expect(titleLayout(56, 25, true))
      .toEqual({ x: 21, width: 0, maxWidth: 0 });
    // 60 wide: 2px between the boxes, so 2px of title (with ellipsis).
    expect(titleLayout(60, 25, true))
      .toEqual({ x: 21, width: 2, maxWidth: 2 });
  });
});

describe("mountWindow title fitting", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("writes the fitted position, width and clipping", async () => {
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const el = document.createElement("div");
    document.body.append(el);
    const win = mountWindow(el, {
      title: "", onClose: () => {}, onZoom: () => {},
    });
    Object.defineProperty(el, "offsetWidth", { value: 300, configurable: true });
    const title = el.querySelector<HTMLElement>(".osm-title")!;
    vi.spyOn(title, "getBoundingClientRect").mockImplementation(() =>
      ({ width: (title.textContent ?? "").length * 10 }) as DOMRect);
    await new Promise((r) => setTimeout(r, 0));

    win.setTitle("A Very Long Window Title That Is Much Wider Than Its Window");
    expect(el.style.getPropertyValue("--osm-title-x")).toBe("21px");
    expect(el.style.getPropertyValue("--osm-title-w")).toBe("242px");
    expect(title.style.maxWidth).toBe("242px");
    expect(el.classList.contains("osm-title-empty")).toBe(false);

    win.setTitle("Short");
    expect(el.style.getPropertyValue("--osm-title-x")).toBe("125px");
    expect(el.style.getPropertyValue("--osm-title-w")).toBe("50px");
    expect(title.style.maxWidth).toBe("");
    expect(el.classList.contains("osm-title-empty")).toBe(false);

    win.setTitle("");
    expect(el.style.getPropertyValue("--osm-title-x")).toBe("150px");
    expect(el.style.getPropertyValue("--osm-title-w")).toBe("0px");
    expect(title.style.maxWidth).toBe("");
    expect(el.classList.contains("osm-title-empty")).toBe(true);
    win.destroy();
    error.mockRestore();
  });
});
