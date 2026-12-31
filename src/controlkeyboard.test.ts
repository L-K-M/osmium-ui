// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bindDialogKeys, mountPopup, setEnabled, trackPress,
} from "./controls.js";
import type { Popup } from "./controls.js";

const wait = (ms = 5) => new Promise((r) => setTimeout(r, ms));

function button(label = "OK"): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "osm-button";
  b.textContent = label;
  document.body.append(b);
  return b;
}

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(() => vi.restoreAllMocks());

describe("setEnabled on a button", () => {
  it("keeps the keyboard on a focused button with aria-disabled, then disables it on blur", async () => {
    const b = button();
    const other = button("Other");
    b.focus();
    expect(document.activeElement).toBe(b);

    setEnabled(b, false);
    expect(document.activeElement).toBe(b);
    expect(b.disabled).toBe(false);
    expect(b.getAttribute("aria-disabled")).toBe("true");

    other.focus();
    await wait();
    expect(b.disabled).toBe(true);
    expect(b.getAttribute("aria-disabled")).toBeNull();

    setEnabled(b, true);
    expect(b.disabled).toBe(false);
    expect(b.getAttribute("aria-disabled")).toBeNull();
  });

  it("re-enabling before blur leaves the button usable", async () => {
    const b = button();
    const other = button("Other");
    b.focus();
    setEnabled(b, false);
    setEnabled(b, true);
    expect(b.disabled).toBe(false);
    expect(b.getAttribute("aria-disabled")).toBeNull();

    other.focus();
    await wait();
    expect(b.disabled).toBe(false);
  });

  it("disables an unfocused button immediately", () => {
    const b = button();
    setEnabled(b, false);
    expect(b.disabled).toBe(true);
    expect(b.getAttribute("aria-disabled")).toBeNull();
    setEnabled(b, true);
    expect(b.disabled).toBe(false);
  });

  it("ignores presses and assistive clicks while aria-disabled", () => {
    const b = button();
    const acted: string[] = [];
    trackPress(b, () => acted.push("press"));
    b.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 59, bottom: 20, width: 59, height: 20 }) as DOMRect;
    b.focus();
    setEnabled(b, false);

    b.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, button: 0, pointerId: 1,
      clientX: 5, clientY: 5,
    }));
    b.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, cancelable: true, button: 0, pointerId: 1,
      clientX: 5, clientY: 5,
    }));
    b.dispatchEvent(new MouseEvent("click", {
      bubbles: true, cancelable: true, detail: 0,
    }));
    expect(acted).toEqual([]);

    setEnabled(b, true);
    b.dispatchEvent(new MouseEvent("click", {
      bubbles: true, cancelable: true, detail: 0,
    }));
    expect(acted).toEqual(["press"]);
  });
});

describe("held Return", () => {
  it("does not run a tracked button on repeated Enter keydowns", () => {
    const b = button();
    const acted: string[] = [];
    trackPress(b, () => acted.push("press"));
    b.focus();

    const first = new KeyboardEvent("keydown", {
      key: "Enter", bubbles: true, cancelable: true, repeat: false,
    });
    const repeat = new KeyboardEvent("keydown", {
      key: "Enter", bubbles: true, cancelable: true, repeat: true,
    });
    b.dispatchEvent(first);
    b.dispatchEvent(repeat);
    expect(first.defaultPrevented).toBe(false);
    expect(repeat.defaultPrevented).toBe(true);
  });
});

describe("aria-disabled on a pop-up", () => {
  it("does not open by key or pointer until enabled", () => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "osm-popup";
    b.textContent = "One";
    document.body.append(b);
    const chosen: number[] = [];
    let popup: Popup | null = null;
    try {
      popup = mountPopup(b, {
        items: ["One", "Two"], selected: 0, onChange: (i) => chosen.push(i),
      });
      b.focus();
      setEnabled(b, false);
      b.dispatchEvent(new KeyboardEvent("keydown", {
        key: "ArrowDown", bubbles: true, cancelable: true,
      }));
      expect(document.querySelector(".osm-menu")).toBeNull();
      b.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, cancelable: true, button: 0, pointerId: 1,
        clientX: 5, clientY: 5,
      }));
      expect(document.querySelector(".osm-menu")).toBeNull();

      setEnabled(b, true);
      b.dispatchEvent(new KeyboardEvent("keydown", {
        key: "ArrowDown", bubbles: true, cancelable: true,
      }));
      expect(document.querySelector(".osm-menu")).not.toBeNull();
      chosen.length = 0;
    } finally {
      popup?.destroy();
    }
  });
});

describe("aria-disabled in dialog keys", () => {
  it("does not press a dimmed default button", () => {
    const ok = button("OK");
    ok.getClientRects = () =>
      [new DOMRect(0, 0, 59, 20)] as unknown as DOMRectList;
    let pressed = 0;
    const unbind = bindDialogKeys(ok, null, { ok: () => { pressed++; } });
    try {
      ok.setAttribute("aria-disabled", "true");
      const dimmed = new KeyboardEvent("keydown", {
        key: "Enter", bubbles: true, cancelable: true,
      });
      document.body.dispatchEvent(dimmed);
      expect(dimmed.defaultPrevented).toBe(false);
      expect(pressed).toBe(0);

      ok.removeAttribute("aria-disabled");
      const enabled = new KeyboardEvent("keydown", {
        key: "Enter", bubbles: true, cancelable: true,
      });
      document.body.dispatchEvent(enabled);
      expect(enabled.defaultPrevented).toBe(true);
    } finally {
      unbind();
    }
  });
});
