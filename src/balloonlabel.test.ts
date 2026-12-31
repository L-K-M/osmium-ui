// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachBalloon, balloonHelp, setBalloonHelp } from "./balloon.js";
import type { OsmiumBalloon } from "./balloon.js";

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let open: OsmiumBalloon[] = [];

beforeEach(() => {
  document.body.textContent = "";
  document.documentElement.className = "";
});
afterEach(async () => {
  for (const b of open) b.detach();
  open = [];
  setBalloonHelp("hidden");
  await wait();
  vi.restoreAllMocks();
});

function track<T extends OsmiumBalloon>(b: T): T {
  open.push(b);
  return b;
}

/** A label whose control lives outside it, named with `for`. */
function external(): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = document.createElement("label");
  label.htmlFor = "separate";
  label.textContent = "Outside";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.id = "separate";
  document.body.append(label, input);
  label.getBoundingClientRect = () => new DOMRect(100, 100, 60, 16);
  input.getBoundingClientRect = () => new DOMRect(170, 100, 14, 12);
  return { label, input };
}

describe("balloon on a checkbox label", () => {
  it("describes the control the label belongs to, not the label", () => {
    const label = document.createElement("label");
    label.htmlFor = "box";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = "box";
    document.body.append(label, input);
    input.setAttribute("aria-describedby", "extra");

    const b = track(attachBalloon(label, { content: "Check me" }));
    expect(label.hasAttribute("aria-describedby")).toBe(false);
    expect(input.getAttribute("aria-describedby"))
      .toBe(`extra ${b.element.id}`);

    b.detach();
    expect(label.hasAttribute("aria-describedby")).toBe(false);
    expect(input.getAttribute("aria-describedby")).toBe("extra");
  });

  it("works for an input nested inside the label", () => {
    const label = document.createElement("label");
    label.className = "osm-checkbox";
    const input = document.createElement("input");
    input.type = "checkbox";
    label.append(input, "Title");
    document.body.append(label);

    const b = track(attachBalloon(label, { content: "Nested" }));
    expect(input.getAttribute("aria-describedby")).toBe(b.element.id);
    expect(label.hasAttribute("aria-describedby")).toBe(false);
    b.detach();
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("falls back to the label when it labels no control", () => {
    const label = document.createElement("label");
    document.body.append(label);
    const b = track(attachBalloon(label, { content: "Plain label" }));
    expect(label.getAttribute("aria-describedby")).toBe(b.element.id);
    b.detach();
    expect(label.hasAttribute("aria-describedby")).toBe(false);
  });

  it("follows the control's attribute changes and keyboard focus", async () => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    label.append(input, "Title");
    document.body.append(label);
    label.getBoundingClientRect = () => new DOMRect(100, 100, 80, 16);

    const b = track(attachBalloon(label, {
      content: () => input.disabled ? "Dimmed reason" : "Enabled reason",
    }));
    expect(b.element.textContent).toBe("Enabled reason");
    input.disabled = true;
    await wait();
    expect(b.element.textContent).toBe("Dimmed reason");
    input.disabled = false;
    await wait();
    expect(b.element.textContent).toBe("Enabled reason");

    setBalloonHelp("shown");
    expect(balloonHelp()).toBe("shown");
    document.documentElement.classList.add("osm-kbd");
    input.focus();
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await wait(130);
    expect(b.open).toBe(true);
    input.blur();
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(b.open).toBe(false);
  });

  it("opens on focus and closes on Escape for a for= label's control", async () => {
    const { label, input } = external();
    const b = track(attachBalloon(label, { content: "External help" }));
    setBalloonHelp("shown");
    document.documentElement.classList.add("osm-kbd");
    input.focus();
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await wait(130);
    expect(b.target).toBe(label);
    expect(b.open).toBe(true);

    const esc = new KeyboardEvent("keydown", {
      key: "Escape", bubbles: true, cancelable: true,
    });
    input.dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(b.open).toBe(false);
  });

  it("opens on hover over a for= label's control and stays moving between them", async () => {
    const { label, input } = external();
    const outside = document.createElement("div");
    document.body.append(outside);
    outside.getBoundingClientRect = () => new DOMRect(300, 300, 10, 10);
    let hit: Element | null = null;
    vi.spyOn(document, "elementFromPoint").mockImplementation(() => hit);
    const b = track(attachBalloon(label, { content: "Hover help" }));
    setBalloonHelp("shown");

    const move = (el: Element, x: number, y: number, type = "pointermove") => {
      hit = el;
      el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerType: "mouse",
        clientX: x, clientY: y,
      }));
    };
    move(label, 110, 110, "pointerover");
    move(label, 110, 110);
    await wait(130);
    expect(b.open).toBe(true);

    move(input, 175, 106);
    expect(b.open).toBe(true);
    move(outside, 305, 305);
    expect(b.open).toBe(false);
  });

  it("follows change events on a for= label's control", async () => {
    const { label, input } = external();
    let calls = 0;
    let state = "Unchecked";
    const b = track(attachBalloon(label, {
      content: () => { calls++; return state; },
    }));
    expect(b.element.textContent).toBe("Unchecked");
    const before = calls;
    state = "Checked";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await wait();
    expect(b.element.textContent).toBe("Checked");
    expect(calls).toBe(before + 1);
  });

  it("runs a nested control's content function once per change event", async () => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    label.append(input, "Nested");
    document.body.append(label);
    let calls = 0;
    let state = "Off";
    const b = track(attachBalloon(label, {
      content: () => { calls++; return state; },
    }));
    const before = calls;
    state = "On";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await wait();
    expect(b.element.textContent).toBe("On");
    expect(calls).toBe(before + 1);
  });

  it("lets help attached directly to the input take precedence", async () => {
    const { label, input } = external();
    const labelHelp = track(attachBalloon(label, { content: "Label help" }));
    const inputHelp = track(attachBalloon(input, { content: "Input help" }));
    setBalloonHelp("shown");
    document.documentElement.classList.add("osm-kbd");
    input.focus();
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await wait(130);
    expect(inputHelp.open).toBe(true);
    expect(labelHelp.open).toBe(false);
  });
});
