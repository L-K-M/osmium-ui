// @vitest-environment happy-dom
// The scroll bar's track press and its auto-repeat: happy-dom lays nothing
// out, so the bar, arrows, thumb, scrolling extent and clamped scroll
// position are simulated, including the thumb moving after each step.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachScrollbar } from "./controls.js";
import type { ScrollAxis } from "./controls.js";

function rect(left: number, top: number, width: number, height: number) {
  return { left, top, right: left + width, bottom: top + height,
    width, height, x: left, y: top, toJSON() {} } as DOMRect;
}

interface MountOptions {
  axis?: ScrollAxis;
  /** The scrollable extent beyond the page. */
  max?: number;
  /** Scroll position at mount. */
  at?: number;
  /** The view's page size along the axis. */
  page?: number;
  /** The bar's length. */
  bar?: number;
}

/** A bar 200 long over a 200px page; the view clamps its scroll position
 * and the thumb repositions from a scroll event, as in a browser. */
function mount({ axis = "vertical", max = 60, at = 0, page = 200,
                 bar: length = 200 }: MountOptions = {}) {
  const host = document.createElement("div");
  const view = document.createElement("div");
  host.append(view);
  document.body.append(host);
  const vertical = axis === "vertical";
  const pageProp = vertical ? "clientHeight" : "clientWidth";
  const extentProp = vertical ? "scrollHeight" : "scrollWidth";
  const posProp = vertical ? "scrollTop" : "scrollLeft";
  Object.defineProperty(view, pageProp, { value: page, configurable: true });
  Object.defineProperty(view, extentProp, { value: page + max,
                                             configurable: true });
  let pos = 0;
  Object.defineProperty(view, posProp, {
    configurable: true,
    get: () => pos,
    set: (v: number) => {
      const next = Math.max(0, Math.min(max, Math.round(v)));
      const changed = next !== pos;
      pos = next;
      if (changed) view.dispatchEvent(new Event("scroll"));
    },
  });
  const sb = attachScrollbar(host, view, 16, axis);
  const bar = host.querySelector<HTMLElement>(
    vertical ? ".osm-scrollbar" : ".osm-hscrollbar")!;
  const back = bar.querySelector<HTMLElement>(
    vertical ? ".osm-sb-up" : ".osm-sb-left")!;
  const forward = bar.querySelector<HTMLElement>(
    vertical ? ".osm-sb-down" : ".osm-sb-right")!;
  const thumb = bar.querySelector<HTMLElement>(".osm-sb-thumb")!;
  Object.defineProperty(bar, vertical ? "offsetHeight" : "offsetWidth",
                        { value: length, configurable: true });
  // The thumb's position follows what placeThumb writes, starting at 15.
  if (vertical) {
    Object.defineProperty(thumb, "offsetTop", {
      configurable: true,
      get: () => {
        const v = parseFloat(thumb.style.top);
        return Number.isFinite(v) ? v : 15;
      },
    });
  } else {
    Object.defineProperty(thumb, "offsetLeft", {
      configurable: true,
      get: () => {
        const v = parseFloat(thumb.style.left);
        return Number.isFinite(v) ? v : 15;
      },
    });
  }
  if (vertical) {
    bar.getBoundingClientRect = () => rect(0, 0, 16, length);
    back.getBoundingClientRect = () => rect(0, 0, 16, 16);
    forward.getBoundingClientRect = () => rect(0, length - 16, 16, 16);
  } else {
    bar.getBoundingClientRect = () => rect(0, 0, length, 16);
    back.getBoundingClientRect = () => rect(0, 0, 16, 16);
    forward.getBoundingClientRect = () => rect(length - 16, 0, 16, 16);
  }
  // Attach update ran before the boxes existed; set the start position now.
  view[posProp] = at;
  sb.update();
  const posNow = () => (view as unknown as Record<string, number>)[posProp]!;
  const thumbNow = () => (vertical ?
    thumb.offsetTop : thumb.offsetLeft);
  return { host, view, sb, bar, thumb, posNow, thumbNow,
    point: (along: number): [number, number] => vertical ? [8, along]
      : [along, 8] };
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

describe.each(["vertical", "horizontal"] as const)(
  "attachScrollbar's %s track press", (axis) => {
  it("pages down and holds at the end while the thumb moves past", () => {
    const { bar, posNow, thumbNow, point } = mount({ axis, max: 60 });
    expect(thumbNow()).toBe(15);
    const [x, y] = point(54); // below the thumb's rows 15..31
    press(bar, x, y);
    expect(posNow()).toBe(60); // one page down, clamped to the end
    expect(thumbNow()).toBe(168);
    vi.advanceTimersByTime(250);
    expect(posNow()).toBe(60);
    expect(thumbNow()).toBe(168);
    // The repeat continues in the same direction, not back to the start.
    vi.advanceTimersByTime(500);
    expect(posNow()).toBe(60);
    press(bar, x, y, "pointerup");
  });

  it("pages up and holds at the start while the thumb moves past", () => {
    const { bar, posNow, thumbNow, point } = mount({ axis, max: 60,
                                                     at: 60 });
    expect(thumbNow()).toBe(168);
    const [x, y] = point(54); // above the thumb's rows 168..169
    press(bar, x, y);
    expect(posNow()).toBe(0);
    expect(thumbNow()).toBe(15);
    vi.advanceTimersByTime(250);
    expect(posNow()).toBe(0);
    vi.advanceTimersByTime(500);
    expect(posNow()).toBe(0);
    press(bar, x, y, "pointerup");
  });

  it("stops off the bar and resumes on the pressed side", () => {
    const { bar, posNow, point } = mount({ axis, max: 1800 });
    const [x, y] = point(170);
    press(bar, x, y);
    expect(posNow()).toBe(184);
    vi.advanceTimersByTime(250);
    expect(posNow()).toBe(368);
    // Outside the bar (far along its axis) stops the repeat.
    const [ox, oy] = point(600);
    press(bar, ox, oy, "pointermove");
    vi.advanceTimersByTime(500);
    expect(posNow()).toBe(368);
    // Back at the original side of the thumb, it pages on.
    press(bar, x, y, "pointermove");
    vi.advanceTimersByTime(50);
    expect(posNow()).toBe(552);
    // Over an arrow also stops it.
    press(bar, ...point(8), "pointermove");
    vi.advanceTimersByTime(500);
    expect(posNow()).toBe(552);
    press(bar, x, y, "pointerup");
    vi.advanceTimersByTime(500);
    expect(posNow()).toBe(552);
  });

  it("stops when the thumb crosses the pointer or lands on it, and resumes on its side", () => {
    const { bar, posNow, thumbNow, point } = mount({ axis, max: 600 });
    // Press below the thumb (rows 15..31) at 54: one step of 184 puts the
    // thumb at rows 62..78, past the pointer.
    const [x, y] = point(54);
    press(bar, x, y);
    expect(posNow()).toBe(184);
    expect(thumbNow()).toBe(62);
    vi.advanceTimersByTime(400);
    expect(posNow()).toBe(184); // the thumb crossed the pointer: stopped
    // Landing on the thumb (70) and on the far side (54) also stop.
    press(bar, ...point(70), "pointermove");
    vi.advanceTimersByTime(200);
    expect(posNow()).toBe(184);
    press(bar, ...point(54), "pointermove");
    vi.advanceTimersByTime(200);
    expect(posNow()).toBe(184);
    // Back below the current thumb it pages again, then the thumb passes
    // the pointer again and stops at 368.
    press(bar, ...point(90), "pointermove");
    vi.advanceTimersByTime(150);
    expect(posNow()).toBe(368);
    expect(thumbNow()).toBe(109);
    vi.advanceTimersByTime(300);
    expect(posNow()).toBe(368);
    press(bar, x, y, "pointerup");
  });

  it("stops on a thumb that reaches an upward press and resumes above it", () => {
    const { bar, posNow, thumbNow, point } = mount({ axis, max: 600,
                                                     at: 600 });
    expect(thumbNow()).toBe(168);
    // Start above the thumb at 80: one step upward leaves the thumb at
    // rows 121..137 (still above the pointer); the next puts it at 74..90,
    // on the pointer, so the repeat stops at 232.
    const [x, y] = point(80);
    press(bar, x, y);
    expect(posNow()).toBe(416);
    expect(thumbNow()).toBe(121);
    vi.advanceTimersByTime(250);
    expect(posNow()).toBe(232);
    expect(thumbNow()).toBe(74);
    vi.advanceTimersByTime(400);
    expect(posNow()).toBe(232); // pointer 80 is on the thumb
    // Moving above the thumb (70) resumes; one step puts the thumb at
    // 27..43, below the pointer, and it stops at 48.
    press(bar, ...point(70), "pointermove");
    vi.advanceTimersByTime(200);
    expect(posNow()).toBe(48);
    expect(thumbNow()).toBe(27);
    vi.advanceTimersByTime(400);
    expect(posNow()).toBe(48); // pointer 70 crossed to the far side
    press(bar, ...point(54), "pointermove");
    vi.advanceTimersByTime(200);
    expect(posNow()).toBe(48);
    // On the thumb (30) still stops; above it (20) resumes to the start,
    // where the thumb lands on the pointer again.
    press(bar, ...point(30), "pointermove");
    vi.advanceTimersByTime(200);
    expect(posNow()).toBe(48);
    press(bar, ...point(20), "pointermove");
    vi.advanceTimersByTime(150);
    expect(posNow()).toBe(0);
    expect(thumbNow()).toBe(15);
    vi.advanceTimersByTime(400);
    expect(posNow()).toBe(0);
    press(bar, x, y, "pointerup");
  });
});
