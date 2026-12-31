// @vitest-environment happy-dom
// happy-dom lays nothing out: these tests give the window element the
// offset box a positioned browser window would have.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachWindowMovement } from "./index.js";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function positioned(x: number, y: number, w: number, h: number): HTMLElement {
  const el = document.createElement("div");
  document.body.append(el);
  const box = (inline: string, initial: number) => {
    const written = parseFloat(inline);
    return Number.isNaN(written) ? initial : written;
  };
  Object.defineProperties(el, {
    offsetLeft: { get: () => box(el.style.left, x), configurable: true },
    offsetTop: { get: () => box(el.style.top, y), configurable: true },
    offsetWidth: { get: () => box(el.style.width, w), configurable: true },
    offsetHeight: { get: () => box(el.style.height, h), configurable: true },
  });
  return el;
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true, cancelable: true, button: type === "pointerdown" ? 0 : -1,
    pointerId: 1, clientX: x, clientY: y,
  });
}

describe("attachWindowMovement", () => {
  it("is public and drags a positioned window inside the screen", () => {
    expect(attachWindowMovement).toBeTypeOf("function");
    const el = positioned(100, 50, 200, 100);
    const moves = attachWindowMovement(el, { top: 20 });
    moves.drag(pointer("pointerdown", 130, 80));
    window.dispatchEvent(pointer("pointermove", 2000, 2000));
    expect(el.style.left).toBe(`${window.innerWidth - 40}px`);
    expect(el.style.top).toBe(`${window.innerHeight - 40}px`);
    window.dispatchEvent(pointer("pointermove", -2000, -2000));
    expect(el.style.left).toBe("-160px"); // 40px of the 200px window stays
    expect(el.style.top).toBe("20px");
    window.dispatchEvent(pointer("pointerup", 0, 0));
    moves.destroy();
  });

  it("grows from the pinned top left, bounded by minSize", () => {
    const el = positioned(100, 50, 300, 160);
    const moves = attachWindowMovement(el, {
      minSize: { w: 260, h: 150 } });
    moves.grow(pointer("pointerdown", 390, 200));
    window.dispatchEvent(pointer("pointermove", 340, 180));
    expect(el.style.left).toBe("100px");
    expect(el.style.top).toBe("50px");
    expect(el.style.right).toBe("auto");
    expect(el.style.bottom).toBe("auto");
    expect(el.style.width).toBe("260px");
    expect(el.style.height).toBe("150px");
    window.dispatchEvent(pointer("pointerup", 340, 180));
    moves.destroy();
  });

  it("alternates the user and standard frames", () => {
    const el = positioned(100, 50, 300, 160);
    const moves = attachWindowMovement(el, {
      standardSize: { w: 680, h: 480 }, top: 20 });
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["100px", "50px", "680px", "480px"]);
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["100px", "50px", "300px", "160px"]);
    moves.destroy();
  });

  it("keeps the standard frame on screen and validates sizes", () => {
    const el = positioned(900, 700, 300, 160);
    let current: unknown;
    const moves = attachWindowMovement(el, {
      top: 20,
      standardSize(size: { w: number; h: number }) {
        current = size;
        return { w: 680, h: 480 };
      },
    });
    moves.zoom();
    expect(current).toEqual({ w: 300, h: 160 });
    expect([el.style.left, el.style.top]).toEqual([
      `${window.innerWidth - 8 - 680}px`,
      `${window.innerHeight - 8 - 480}px`,
    ]);
    moves.destroy();
    expect(() => attachWindowMovement(el, {
      minSize: { w: 0, h: 160 } })).toThrow(/minSize/);
    const bare = attachWindowMovement(el);
    expect(() => bare.grow(pointer("pointerdown", 1, 1))).toThrow(/minSize/);
    expect(() => bare.zoom()).toThrow(/standardSize/);
    bare.destroy();
  });

  it("restores the user frame after a changing standardSize", () => {
    const el = positioned(110, 60, 300, 190);
    const moves = attachWindowMovement(el, {
      standardSize: (current: { w: number; h: number }) => ({
        w: current.w + 80, h: current.h + 60,
      }),
    });
    moves.zoom();
    expect([el.style.width, el.style.height]).toEqual(["380px", "250px"]);
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["110px", "60px", "300px", "190px"]);
    moves.destroy();
  });

  it("recognizes the zoomed frame across a viewport resize", () => {
    const el = positioned(110, 60, 300, 190);
    const moves = attachWindowMovement(el, {
      standardSize: { w: 520, h: 360 }, top: 20 });
    moves.zoom();
    expect([el.style.width, el.style.height]).toEqual(["520px", "360px"]);
    vi.stubGlobal("innerWidth", 572);
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["110px", "60px", "300px", "190px"]);
    moves.destroy();
  });

  it("leaves a draggable title bar when the old position is off screen", () => {
    vi.stubGlobal("innerWidth", 1024);
    vi.stubGlobal("innerHeight", 680);
    const el = positioned(707, 510, 300, 190);
    const moves = attachWindowMovement(el, {
      standardSize: { w: 520, h: 360 }, top: 20,
    });
    moves.zoom();
    vi.stubGlobal("innerWidth", 560);
    vi.stubGlobal("innerHeight", 410);
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["520px", "370px", "300px", "190px"]);
    moves.destroy();
  });

  it("preserves a partially visible position on restore", () => {
    const el = positioned(-200, 20, 300, 190);
    const moves = attachWindowMovement(el, {
      standardSize: { w: 520, h: 360 }, top: 20, keepVisible: 80,
    });
    moves.zoom();
    moves.zoom();
    expect([el.style.left, el.style.top]).toEqual(["-200px", "20px"]);
    moves.destroy();
  });

  it("preserves a manual frame made while zoomed", () => {
    const el = positioned(110, 60, 300, 190);
    const moves = attachWindowMovement(el, {
      standardSize: { w: 520, h: 360 }, top: 20 });
    moves.zoom();
    Object.assign(el.style, {
      left: "150px", top: "80px", width: "400px", height: "300px",
    });
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["150px", "80px", "520px", "360px"]);
    moves.zoom();
    expect([el.style.left, el.style.top, el.style.width, el.style.height])
      .toEqual(["150px", "80px", "400px", "300px"]);
    moves.destroy();
  });

  it("keeps the visible strip while growing an edge-clamped window smaller", () => {
    const el = positioned(-260, 60, 300, 190);
    const moves = attachWindowMovement(el, {
      minSize: { w: 180, h: 100 }, keepVisible: 40 });
    moves.grow(pointer("pointerdown", 34, 249));
    window.dispatchEvent(pointer("pointermove", 1, 249));
    expect(el.style.left).toBe("-260px");
    expect(el.style.width).toBe("300px");
    window.dispatchEvent(pointer("pointermove", -90, 249));
    expect(el.style.left).toBe("-260px");
    expect(el.style.width).toBe("300px");
    window.dispatchEvent(pointer("pointerup", -90, 249));
    moves.destroy();
  });

  it("stops an active drag when destroyed", () => {
    const el = positioned(100, 50, 200, 100);
    const moves = attachWindowMovement(el);
    moves.drag(pointer("pointerdown", 130, 80));
    moves.destroy();
    window.dispatchEvent(pointer("pointermove", 230, 180));
    expect(el.style.left).toBe("100px");
    expect(el.style.top).toBe("50px");
  });
});
