// @vitest-environment happy-dom
// Little arrows: two native buttons that step on press, repeat while
// held, step from the keyboard (ArrowUp/ArrowDown on the buttons or
// the optional number field), disable, and restore the host on
// destroy.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTROL_SPRITES } from "./controlsprites.js";
import { mountStepper } from "./stepper.js";

const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true,
  }));

describe("mountStepper", () => {
  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
  });
  afterEach(() => { vi.useRealTimers(); });

  it("builds the two buttons in a labelled group", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const steps: number[] = [];
    const s = mountStepper(host, { label: "Copies",
                                   onStep: (d) => steps.push(d) });
    expect(host.classList.contains("osm-stepper")).toBe(true);
    expect(host.getAttribute("role")).toBe("group");
    expect(host.getAttribute("aria-label")).toBe("Copies");
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    const down = host.querySelector<HTMLButtonElement>(".osm-step-down")!;
    expect(up.type).toBe("button");
    expect(up.getAttribute("aria-label")).toBe("Increase Copies");
    expect(down.getAttribute("aria-label")).toBe("Decrease Copies");
    up.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    down.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    expect(steps).toEqual([1, -1]);
    // A pointer click (detail 1) is handled by the press tracking.
    up.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    expect(steps).toEqual([1, -1]);
    s.destroy();
    expect(host.children).toHaveLength(0);
    expect(host.classList.contains("osm-stepper")).toBe(false);
    expect(host.hasAttribute("role")).toBe(false);
    expect(host.hasAttribute("aria-label")).toBe(false);
  });

  it("steps once on press and repeats while held, cancelling off the arrow", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const steps: number[] = [];
    mountStepper(host, { label: "Copies", onStep: (d) => steps.push(d) });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    const at = (type: string, x: number, y: number) =>
      up.dispatchEvent(new PointerEvent(type, {
        bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: y,
      }));
    at("pointerdown", 5, 5);
    expect(steps).toEqual([1]);
    expect(up.classList.contains("osm-pressed")).toBe(true);
    vi.advanceTimersByTime(249);
    expect(steps).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(steps).toEqual([1, 1]);
    vi.advanceTimersByTime(50);
    expect(steps).toEqual([1, 1, 1]);
    at("pointermove", 30, 30); // dragged off: highlight goes, no step
    expect(up.classList.contains("osm-pressed")).toBe(false);
    vi.advanceTimersByTime(50);
    expect(steps).toEqual([1, 1, 1]);
    at("pointermove", 5, 5); // back over: resumes
    expect(up.classList.contains("osm-pressed")).toBe(true);
    vi.advanceTimersByTime(50);
    expect(steps).toEqual([1, 1, 1, 1]);
    at("pointerup", 5, 5);
    expect(up.classList.contains("osm-pressed")).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual([1, 1, 1, 1]);
  });

  it("stops repeating if its arrow leaves the document mid-press", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const steps: number[] = [];
    mountStepper(host, { label: "Copies", onStep: (d) => steps.push(d) });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    up.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
    }));
    expect(steps).toEqual([1]);
    up.remove();
    vi.advanceTimersByTime(2000);
    expect(steps).toEqual([1]);
  });

  it("steps with ArrowUp and ArrowDown on the buttons and the input", () => {
    const host = document.createElement("div");
    const input = document.createElement("input");
    document.body.append(host, input);
    const steps: number[] = [];
    const s = mountStepper(host, { label: "Copies", input,
                                   onStep: (d) => steps.push(d) });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    const e1 = new KeyboardEvent("keydown", {
      key: "ArrowUp", bubbles: true, cancelable: true,
    });
    up.dispatchEvent(e1);
    expect(e1.defaultPrevented).toBe(true);
    const e2 = new KeyboardEvent("keydown", {
      key: "ArrowDown", bubbles: true, cancelable: true,
    });
    input.dispatchEvent(e2);
    expect(e2.defaultPrevented).toBe(true);
    expect(steps).toEqual([1, -1]);
    // Modified keys and other keys are left to the browser.
    input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "ArrowUp", metaKey: true, bubbles: true, cancelable: true,
    }));
    input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "a", bubbles: true, cancelable: true,
    }));
    expect(steps).toEqual([1, -1]);
    // A disabled field leaves its keys alone.
    input.disabled = true;
    input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "ArrowUp", bubbles: true, cancelable: true,
    }));
    expect(steps).toEqual([1, -1]);
    s.destroy();
    input.disabled = false;
    input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "ArrowUp", bubbles: true, cancelable: true,
    }));
    expect(steps).toEqual([1, -1]);
  });

  it("disables both arrows and stops a press in progress", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const steps: number[] = [];
    const s = mountStepper(host, { label: "Copies", disabled: true,
                                   onStep: (d) => steps.push(d) });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    const down = host.querySelector<HTMLButtonElement>(".osm-step-down")!;
    expect(up.disabled && down.disabled).toBe(true);
    expect(host.classList.contains("osm-disabled")).toBe(true);
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    up.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
    }));
    up.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    expect(steps).toEqual([]);
    s.setDisabled(false);
    expect(up.disabled || down.disabled).toBe(false);
    up.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
    }));
    expect(steps).toEqual([1]);
    s.setDisabled(true);
    vi.advanceTimersByTime(500);
    expect(steps).toEqual([1]);
    expect(up.classList.contains("osm-pressed")).toBe(false);
    s.setDisabled(false);
    vi.advanceTimersByTime(100);
    expect(steps).toEqual([1]);
  });

  it("stops repeating when onStep disables the stepper synchronously", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    let count = 0;
    let s: ReturnType<typeof mountStepper>;
    s = mountStepper(host, { label: "Copies", onStep: () => {
      count++;
      if (count === 2) s.setDisabled(true);
    } });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    const at = (type: string, x: number, y: number) =>
      up.dispatchEvent(new PointerEvent(type, {
        bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: y,
      }));
    at("pointerdown", 5, 5);
    expect(count).toBe(1);
    vi.advanceTimersByTime(250);
    expect(count).toBe(2);
    expect(up.disabled).toBe(true);
    expect(up.classList.contains("osm-pressed")).toBe(false);
    // Release and move away, then re-enable: no timer survives.
    at("pointermove", 30, 30);
    at("pointerup", 30, 30);
    vi.advanceTimersByTime(520);
    expect(count).toBe(2);
    s.setDisabled(false);
    vi.advanceTimersByTime(1000);
    expect(count).toBe(2);
    // A new press still works and repeats normally.
    at("pointerdown", 5, 5);
    expect(count).toBe(3);
    vi.advanceTimersByTime(250);
    expect(count).toBe(4);
    at("pointerup", 5, 5);
  });

  it("does not schedule a repeat when the first step disables or destroys", () => {
    vi.useFakeTimers();
    for (const action of ["disable", "destroy"] as const) {
      document.body.textContent = "";
      const host = document.createElement("div");
      document.body.append(host);
      let count = 0;
      let s: ReturnType<typeof mountStepper>;
      s = mountStepper(host, { label: "Copies", onStep: () => {
        count++;
        if (action === "disable") s.setDisabled(true);
        else s.destroy();
      } });
      const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
      up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
      up.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
      }));
      expect(count, action).toBe(1);
      // Re-enable before releasing the pointer: no timer may survive.
      if (action === "disable") s.setDisabled(false);
      vi.advanceTimersByTime(1000);
      expect(count, action).toBe(1);
      expect(up.classList.contains("osm-pressed"), action).toBe(false);
      up.dispatchEvent(new PointerEvent("pointerup", {
        bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
      }));
    }
  });

  it("stops repeating when a repeated step destroys the stepper", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    let count = 0;
    let s: ReturnType<typeof mountStepper>;
    s = mountStepper(host, { label: "Copies", onStep: () => {
      count++;
      if (count === 2) s.destroy();
    } });
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    up.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
    }));
    expect(count).toBe(1);
    vi.advanceTimersByTime(250);
    expect(count).toBe(2);
    expect(host.children).toHaveLength(0);
    vi.advanceTimersByTime(1000);
    expect(count).toBe(2);
  });

  it("stops a press on destroy and restores existing attributes", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Before");
    host.classList.add("osm-stepper");
    document.body.append(host);
    const steps: number[] = [];
    const s = mountStepper(host, { onStep: (d) => steps.push(d) });
    expect(host.getAttribute("aria-label")).toBe("Before");
    const up = host.querySelector<HTMLButtonElement>(".osm-step-up")!;
    up.getBoundingClientRect = () => new DOMRect(0, 0, 16, 15);
    up.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 5, clientY: 5,
    }));
    expect(steps).toEqual([1]);
    s.destroy();
    expect(host.children).toHaveLength(0);
    expect(host.classList.contains("osm-stepper")).toBe(true);
    expect(host.getAttribute("role")).toBe("region");
    expect(host.getAttribute("aria-label")).toBe("Before");
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual([1]);
    expect(() => mountStepper(host, { onStep: () => {} })).not.toThrow();
  });
});

describe("little arrow sprites", () => {
  it("are 16 x 15 grids for up/down in normal, pressed and disabled", () => {
    for (const name of ["stepper-up", "stepper-up-pressed",
                        "stepper-up-disabled", "stepper-down",
                        "stepper-down-pressed", "stepper-down-disabled"]) {
      const rows = CONTROL_SPRITES[name]!;
      expect(rows, name).toHaveLength(15);
      expect(rows.every((r) => r.length === 16), name).toBe(true);
    }
    expect(CONTROL_SPRITES["stepper-up-disabled"]!.join(""))
      .not.toMatch(/[0f]/);
  });
});
