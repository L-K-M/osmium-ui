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
});
