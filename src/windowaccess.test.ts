// @vitest-environment happy-dom
// Window boxes and the grow box with the keyboard, focus order and the
// host's keyboard resize (browser tab and native shell).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostWindow } from "./host.js";
import type { HostedWindow, WindowOp } from "./host.js";
import { mountWindow } from "./window.js";
import type { OsmiumWindow } from "./window.js";

const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init,
  });
  el.dispatchEvent(e);
  return e;
};

let error: ReturnType<typeof vi.spyOn>;
const windows: OsmiumWindow[] = [];
const hosted: HostedWindow[] = [];

beforeEach(() => {
  document.body.textContent = "";
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  for (const h of hosted) h.destroy();
  hosted.length = 0;
  for (const w of windows) w.destroy();
  windows.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  error.mockRestore();
});

function mount(attrs: Parameters<typeof mountWindow>[1]): {
  el: HTMLElement; win: OsmiumWindow;
} {
  const el = document.createElement("div");
  document.body.append(el);
  const win = mountWindow(el, attrs);
  windows.push(win);
  return { el, win };
}

describe("window boxes", () => {
  it("are native tabbable buttons and still work from the keyboard", () => {
    const ops: string[] = [];
    const { el } = mount({
      title: "Settings",
      onClose: () => ops.push("close"),
      onZoom: () => ops.push("zoom"),
      onCollapse: () => ops.push("collapse"),
    });
    const boxes = Array.from(el.querySelectorAll<HTMLButtonElement>(".osm-box"));
    expect(boxes.map((b) => b.getAttribute("aria-label")))
      .toEqual(["Close", "Zoom", "Collapse"]);
    for (const b of boxes) {
      expect(b.tabIndex).toBe(0);
      expect(b.getAttribute("type")).toBe("button");
    }
    for (const b of boxes)
      b.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    expect(ops).toEqual(["close", "zoom", "collapse"]);
  });
});

describe("the grow box with the keyboard", () => {
  it("resizes by arrow keys and 10px steps with Shift", () => {
    const calls: [number, number][] = [];
    const { el } = mount({
      title: "Sized",
      onGrow: () => {},
      onResize: (dw, dh) => calls.push([dw, dh]),
    });
    const grow = el.querySelector<HTMLElement>(".osm-grow")!;
    expect(grow.tabIndex).toBe(0);
    expect(grow.getAttribute("role")).toBe("separator");
    expect(grow.getAttribute("aria-label")).toBe("Resize window");
    const right = key(grow, "ArrowRight");
    expect(right.defaultPrevented).toBe(true);
    key(grow, "ArrowLeft");
    key(grow, "ArrowDown");
    key(grow, "ArrowUp");
    const down = key(grow, "ArrowDown", { shiftKey: true });
    expect(down.defaultPrevented).toBe(true);
    key(grow, "ArrowLeft", { shiftKey: true });
    expect(calls).toEqual([[1, 0], [-1, 0], [0, 1], [0, -1], [0, 10],
                           [-10, 0]]);
    // Modifier chords and other keys are left to the browser.
    const chord = key(grow, "ArrowRight", { ctrlKey: true });
    expect(chord.defaultPrevented).toBe(false);
    const tab = key(grow, "Tab");
    expect(tab.defaultPrevented).toBe(false);
    expect(calls).toHaveLength(6);
  });

  it("stops resizing after destroy and stays out of the tab order without onResize", () => {
    const calls: [number, number][] = [];
    const { el, win } = mount({
      title: "Sized", onGrow: () => {}, onResize: (dw, dh) => calls.push([dw, dh]),
    });
    const grow = el.querySelector<HTMLElement>(".osm-grow")!;
    win.destroy();
    key(grow, "ArrowRight");
    expect(calls).toEqual([]);

    const plain = mount({ title: "Pointer", onGrow: () => {} });
    const plainGrow = plain.el.querySelector<HTMLElement>(".osm-grow")!;
    expect(plainGrow.tabIndex).toBe(-1);
    key(plainGrow, "ArrowRight");
    expect(plainGrow.tabIndex).toBe(-1);
  });
});

describe("hostWindow keyboard resize", () => {
  function host(el: HTMLElement, opts: Parameters<typeof hostWindow>[1]) {
    const h = hostWindow(el, opts);
    hosted.push(h);
    return h;
  }

  it("resizes the drawn window in a browser tab, keeping its top-left", () => {
    const el = document.createElement("div");
    document.body.append(el);
    Object.defineProperty(el, "getBoundingClientRect", {
      configurable: true,
      value: () => {
        const width = parseFloat(el.style.width) || 300;
        const height = parseFloat(el.style.height) || 200;
        return {
          left: parseFloat(el.style.left) || 10,
          top: parseFloat(el.style.top) || 20,
          width, height, right: 10 + width, bottom: 20 + height,
          x: 10, y: 20,
        };
      },
    });
    host(el, { title: "Tab", native: false, grow: { min: { w: 250, h: 150 } } });
    const grow = el.querySelector<HTMLElement>(".osm-grow")!;
    key(grow, "ArrowRight");
    expect(el.style.width).toBe("301px");
    expect(el.style.height).toBe("200px");
    key(grow, "ArrowDown", { shiftKey: true });
    expect(el.style.height).toBe("210px");
    expect([el.style.left, el.style.top, el.style.right, el.style.bottom])
      .toEqual(["10px", "20px", "auto", "auto"]);
    // Clamped to the minimum.
    el.style.width = "250px";
    el.style.height = "150px";
    key(grow, "ArrowLeft");
    key(grow, "ArrowUp", { shiftKey: true });
    expect(el.style.width).toBe("250px");
    expect(el.style.height).toBe("150px");
  });

  it("posts winResize to a native shell and stops after destroy", () => {
    const el = document.createElement("div");
    document.body.append(el);
    const ops: WindowOp[] = [];
    const h = host(el, {
      title: "Native", post: (op) => ops.push(op),
      grow: { min: { w: 100, h: 50 } },
    });
    const grow = el.querySelector<HTMLElement>(".osm-grow")!;
    ops.length = 0;
    key(grow, "ArrowRight");
    key(grow, "ArrowUp", { shiftKey: true });
    expect(ops).toEqual([
      { op: "winResize", dw: 1, dh: 0 },
      { op: "winResize", dw: 0, dh: -10 },
    ]);
    h.destroy();
    ops.length = 0;
    key(grow, "ArrowRight");
    expect(ops).toEqual([]);
  });
});
