// @vitest-environment happy-dom
// happy-dom lays nothing out: these tests give the window element the
// offset box a positioned browser window would have.
import { describe, expect, it } from "vitest";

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

async function api() {
  return await import("./index.js") as unknown as {
    attachWindowMovement?: (el: HTMLElement, opts?: unknown) => {
      drag(e: PointerEvent): void;
      grow(e: PointerEvent): void;
      zoom(): void;
      destroy(): void;
    };
  };
}

describe("attachWindowMovement", () => {
  it("is public and drags a positioned window inside the screen", async () => {
    const { attachWindowMovement } = await api();
    expect(attachWindowMovement).toBeTypeOf("function");
    if (!attachWindowMovement) return;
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

  it("grows from the pinned top left, bounded by minSize", async () => {
    const { attachWindowMovement } = await api();
    if (!attachWindowMovement) throw new Error("missing public export");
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

  it("alternates the user and standard frames", async () => {
    const { attachWindowMovement } = await api();
    if (!attachWindowMovement) throw new Error("missing public export");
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

  it("keeps the standard frame on screen and validates sizes", async () => {
    const { attachWindowMovement } = await api();
    if (!attachWindowMovement) throw new Error("missing public export");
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

  it("stops an active drag when destroyed", async () => {
    const { attachWindowMovement } = await api();
    if (!attachWindowMovement) throw new Error("missing public export");
    const el = positioned(100, 50, 200, 100);
    const moves = attachWindowMovement(el);
    moves.drag(pointer("pointerdown", 130, 80));
    moves.destroy();
    window.dispatchEvent(pointer("pointermove", 230, 180));
    expect(el.style.left).toBe("100px");
    expect(el.style.top).toBe("50px");
  });
});
