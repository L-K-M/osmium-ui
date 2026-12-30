// @vitest-environment happy-dom
// The scroll bar's track press and its auto-repeat: happy-dom lays nothing
// out, so the bar, arrows and thumb get their boxes stubbed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachScrollbar } from "./controls.js";

function rect(left: number, top: number, width: number, height: number) {
  return { left, top, right: left + width, bottom: top + height,
    width, height, x: left, y: top, toJSON() {} } as DOMRect;
}

function mount() {
  const host = document.createElement("div");
  const view = document.createElement("div");
  host.append(view);
  document.body.append(host);
  Object.defineProperty(view, "scrollHeight", { value: 1000, configurable: true });
  Object.defineProperty(view, "clientHeight", { value: 100, configurable: true });
  view.scrollTop = 0;
  const sb = attachScrollbar(host, view, 16);
  const bar = host.querySelector<HTMLElement>(".osm-scrollbar")!;
  const up = bar.querySelector<HTMLElement>(".osm-sb-up")!;
  const down = bar.querySelector<HTMLElement>(".osm-sb-down")!;
  const thumb = bar.querySelector<HTMLElement>(".osm-sb-thumb")!;
  Object.defineProperty(bar, "offsetHeight", { value: 200, configurable: true });
  Object.defineProperty(thumb, "offsetTop", { value: 15, configurable: true });
  bar.getBoundingClientRect = () => rect(0, 0, 16, 200);
  up.getBoundingClientRect = () => rect(0, 0, 16, 16);
  down.getBoundingClientRect = () => rect(0, 184, 16, 16);
  thumb.getBoundingClientRect = () => rect(0, 15, 16, 17);
  sb.update();
  return { host, view, sb, bar, thumb };
}

const press = (el: Element, x: number, y: number, type = "pointerdown") =>
  el.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, button: 0, pointerId: 1,
    pointerType: "mouse", clientX: x, clientY: y,
  }));

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("attachScrollbar's track press", () => {
  it("pages while the pointer is held on the track, then stops off it", () => {
    const { view, bar } = mount();
    // Press below the thumb (thumb rows 15..32 in a 200px bar).
    press(bar, 8, 120);
    // One page: the view's 100px page less one 16px line.
    expect(view.scrollTop).toBe(84);
    vi.advanceTimersByTime(250);
    expect(view.scrollTop).toBe(168);
    // Dragging off the bar stops the repeat though the press lasts.
    press(bar, 300, 400, "pointermove");
    vi.advanceTimersByTime(500);
    expect(view.scrollTop).toBe(168);
    // Back on the track, it pages again.
    press(bar, 8, 120, "pointermove");
    vi.advanceTimersByTime(50);
    expect(view.scrollTop).toBe(252);
    press(bar, 8, 120, "pointerup");
    vi.advanceTimersByTime(500);
    expect(view.scrollTop).toBe(252);
  });

  it("stops over an arrow too", () => {
    const { view, bar } = mount();
    press(bar, 8, 120);
    vi.advanceTimersByTime(250);
    const at = view.scrollTop;
    press(bar, 8, 8, "pointermove"); // the up arrow
    vi.advanceTimersByTime(500);
    expect(view.scrollTop).toBe(at);
  });
});
