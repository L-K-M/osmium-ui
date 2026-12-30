// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU_SEPARATOR, mountPopup } from "./controls.js";
import type { Popup } from "./controls.js";
import { isMenuOpen } from "./modal.js";

const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));

/** Choosing blinks the item, then closes the menu (100 ms). */
const blink = () => new Promise((r) => setTimeout(r, 150));

const menu = () => document.querySelector(".osm-menu")!;
const lit = () => document.querySelector(".osm-menu .osm-highlight")
  ?.textContent;

function press(target: EventTarget, type: string, y: number): void {
  target.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, button: 0, pointerId: 1,
    clientX: 5, clientY: y,
  }));
}

describe("mountPopup", () => {
  let btn: HTMLButtonElement;
  let chosen: number[];
  let popup: Popup;

  beforeEach(() => {
    document.body.textContent = "";
    btn = document.createElement("button");
    document.body.append(btn);
    chosen = [];
    popup = mountPopup(btn, {
      items: ["Mac Standard", MENU_SEPARATOR, "Uncorrected", "Linear"],
      selected: 0,
      onChange: (i) => chosen.push(i),
    });
  });
  // A menu left open would take the next test's presses.
  afterEach(() => popup.destroy());

  it("draws a separator as a divider, not an option", () => {
    key(btn, "ArrowDown");
    const lis = Array.from(menu().children);
    expect(lis.map((li) => li.getAttribute("role")))
      .toEqual(["option", "separator", "option", "option"]);
    expect(lis[1]!.className).toBe("osm-menu-separator");
    expect(lis[1]!.textContent).toBe("");
  });

  it("skips separators with the arrow keys", async () => {
    key(btn, "ArrowDown"); // opens on the current item
    key(menu(), "ArrowDown");
    expect(menu().children[2]!.classList.contains("osm-highlight")).toBe(true);
    key(menu(), "ArrowUp");
    expect(menu().children[0]!.classList.contains("osm-highlight")).toBe(true);
    key(menu(), "ArrowDown");
    key(menu(), "Enter");
    await blink();
    expect(chosen).toEqual([2]);
    expect(btn.textContent).toBe("Uncorrected");
  });

  it("goes to the first and last items, not a separator", () => {
    key(btn, "ArrowDown");
    key(menu(), "End");
    expect(menu().children[3]!.classList.contains("osm-highlight")).toBe(true);
    key(menu(), "Home");
    expect(menu().children[0]!.classList.contains("osm-highlight")).toBe(true);
  });
});

describe("close from code", () => {
  let btn: HTMLButtonElement;
  let chosen: number[];
  let popup: Popup;

  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
    btn = document.createElement("button");
    document.body.append(btn);
    chosen = [];
    popup = mountPopup(btn, {
      items: ["One", "Two", "Three"], selected: 0,
      onChange: (i) => chosen.push(i),
    });
  });
  afterEach(() => { popup.destroy(); vi.restoreAllMocks(); });

  it("closes an open menu without choosing", () => {
    key(btn, "ArrowDown");
    expect(menu()).toBeTruthy();
    key(menu(), "ArrowDown"); // highlight Two
    popup.close();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(isMenuOpen()).toBe(false);
    expect(chosen).toEqual([]);
    expect(popup.selected).toBe(0);
    expect(btn.textContent).toBe("One");
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(btn.classList.contains("osm-pressed")).toBe(false);
    // Closing again, or after destroy(), does nothing.
    popup.close();
    popup.destroy();
    popup.close();
  });

  it("closes when its button leaves the document while open", async () => {
    key(btn, "ArrowDown");
    expect(isMenuOpen()).toBe(true);
    btn.remove();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(isMenuOpen()).toBe(false);
  });

  it("closes when its button is disabled while open", async () => {
    key(btn, "ArrowDown");
    expect(isMenuOpen()).toBe(true);
    btn.disabled = true;
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(isMenuOpen()).toBe(false);
  });
});

describe("stale press after close", () => {
  let btn: HTMLButtonElement;
  let chosen: number[];
  let popup: Popup;

  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
    btn = document.createElement("button");
    document.body.append(btn);
    chosen = [];
    popup = mountPopup(btn, {
      items: ["One", "Two", "Three", "Four"], selected: 0,
      onChange: (i) => chosen.push(i),
    });
  });
  afterEach(() => { popup.destroy(); vi.restoreAllMocks(); });

  it("cannot choose in a menu reopened before the pointer is released",
    async () => {
      // happy-dom lays nothing out: the menu at the origin, four 16px
      // items stacked.
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: HTMLElement) {
          if (this.classList.contains("osm-menu"))
            return new DOMRect(0, 0, 100, 64);
          if (!this.parentElement?.classList.contains("osm-menu"))
            return new DOMRect(0, 0, 0, 0);
          const i = Array.from(this.parentElement.children).indexOf(this);
          return new DOMRect(0, i * 16, 100, 16);
        });
      press(btn, "pointerdown", 5); // opens the menu; the press goes on
      popup.close();
      btn.focus();
      key(btn, "ArrowDown"); // reopen before releasing the old press
      expect(isMenuOpen()).toBe(true);
      press(window, "pointermove", 40); // third item, index 2
      expect(lit()).toBe("One"); // the old drag must not move the new one
      press(window, "pointerup", 40);
      await blink();
      expect(chosen).toEqual([]);
      expect(document.querySelector(".osm-menu")).not.toBeNull();
      // A new press still works: one press closes, the next chooses.
      press(btn, "pointerdown", 5);
      press(btn, "pointerdown", 5);
      press(window, "pointermove", 40);
      press(window, "pointerup", 40);
      await blink();
      expect(chosen).toEqual([2]);
      expect(btn.textContent).toBe("Three");
    });
});

describe("dimmed items", () => {
  let btn: HTMLButtonElement;
  let chosen: number[];
  let popup: Popup;

  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
    btn = document.createElement("button");
    document.body.append(btn);
    chosen = [];
    popup = mountPopup(btn, {
      items: ["Ethernet", { title: "AirPort", disabled: true },
              { title: "Bluetooth" }, MENU_SEPARATOR,
              { title: "Wi-Fi", disabled: true }],
      selected: 0,
      onChange: (i) => chosen.push(i),
    });
  });
  afterEach(() => {
    popup.destroy();
    vi.restoreAllMocks();
  });

  it("draws them dimmed, and enabled items as before", () => {
    // Opened by a press: nothing highlighted.
    press(btn, "pointerdown", 5);
    press(window, "pointerup", 5);
    const lis = Array.from(menu().children);
    expect(lis.map((li) => li.textContent))
      .toEqual(["Ethernet", "AirPort", "Bluetooth", "", "Wi-Fi"]);
    expect(lis.map((li) => li.getAttribute("aria-disabled")))
      .toEqual([null, "true", null, null, "true"]);
    // An item object that isn't disabled is a string item's twin.
    expect(lis[2]!.className).toBe(lis[0]!.className);
    expect(lis[2]!.getAttributeNames()).toEqual(lis[0]!.getAttributeNames());
    key(menu(), "Escape");
  });

  it("skips them with the arrow keys, Home, End and type-select", () => {
    key(btn, "ArrowDown"); // opens on the current item
    expect(lit()).toBe("Ethernet");
    key(menu(), "ArrowDown");
    expect(lit()).toBe("Bluetooth");
    key(menu(), "ArrowDown"); // only dimmed items below: stays
    expect(lit()).toBe("Bluetooth");
    key(menu(), "Home");
    expect(lit()).toBe("Ethernet");
    key(menu(), "End");
    expect(lit()).toBe("Bluetooth");
    key(menu(), "ArrowUp");
    expect(lit()).toBe("Ethernet");
    key(menu(), "a"); // AirPort
    key(menu(), "w"); // Wi-Fi
    expect(lit()).toBe("Ethernet");
    key(menu(), "b");
    expect(lit()).toBe("Bluetooth");
    key(menu(), "Escape");
  });

  it("can't be highlighted or chosen with the pointer", async () => {
    // happy-dom lays nothing out: the menu at the origin, 16px items
    // and a 6px separator, in order.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.classList.contains("osm-menu"))
          return new DOMRect(0, 0, 100, 70);
        if (!this.parentElement?.classList.contains("osm-menu"))
          return new DOMRect(0, 0, 0, 0);
        const i = Array.from(this.parentElement.children).indexOf(this);
        return new DOMRect(0, [0, 16, 32, 48, 54][i]!, 100, i === 3 ? 6 : 16);
      });
    // A click opens the menu and leaves it open.
    press(btn, "pointerdown", 5);
    press(window, "pointerup", 5);
    press(menu(), "pointermove", 20); // AirPort
    expect(lit()).toBeUndefined();
    press(menu(), "pointerdown", 20);
    press(menu(), "pointerup", 20);
    await blink();
    expect(chosen).toEqual([]);
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    press(menu(), "pointermove", 40); // Bluetooth
    expect(lit()).toBe("Bluetooth");

    // A drag that ends on one closes the menu without choosing.
    press(btn, "pointerdown", 5); // closes the open menu
    press(btn, "pointerdown", 5);
    press(window, "pointermove", 60); // Wi-Fi
    expect(lit()).toBeUndefined();
    press(window, "pointerup", 60);
    await blink();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(chosen).toEqual([]);
  });

  it("can be the current item, shown and checked but not chosen", async () => {
    popup.setItems([{ title: "No interfaces found", disabled: true }], 0);
    expect(btn.textContent).toBe("No interfaces found");
    key(btn, "ArrowDown");
    const li = menu().children[0]!;
    expect(li.getAttribute("aria-selected")).toBe("true");
    expect(li.getAttribute("aria-disabled")).toBe("true");
    expect(lit()).toBeUndefined();
    key(menu(), "ArrowDown");
    key(menu(), "Enter");
    await blink();
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    expect(lit()).toBeUndefined();
    expect(chosen).toEqual([]);
    key(menu(), "Escape");
  });

  it("steps from a dimmed current item opened by key", () => {
    popup.setItems(["Bay 1", "Bay 2", { title: "Bay 3", disabled: true },
                    "Bay 4"], 2);
    key(btn, "ArrowDown");
    expect(lit()).toBeUndefined();
    key(menu(), "ArrowDown");
    expect(lit()).toBe("Bay 4");
    key(menu(), "Escape");
    key(btn, "ArrowDown");
    key(menu(), "ArrowUp");
    expect(lit()).toBe("Bay 2");
    key(menu(), "Escape");
    key(btn, "ArrowDown");
    key(menu(), "b");
    expect(lit()).toBe("Bay 4");
    key(menu(), "Escape");
    // Nothing that way: the first item, as before.
    popup.setItems([{ title: "No interfaces found", disabled: true },
                    "Ethernet"], 0);
    key(btn, "ArrowDown");
    key(menu(), "ArrowUp");
    expect(lit()).toBe("Ethernet");
    key(menu(), "Escape");
  });
});

const captures = (o: unknown) => typeof o === "boolean" ? o
  : !!(o as AddEventListenerOptions | undefined)?.capture;

describe("destroy", () => {
  let btn: HTMLButtonElement;
  let popup: Popup;

  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
    btn = document.createElement("button");
    document.body.append(btn);
    popup = mountPopup(btn, {
      items: ["Mac Standard", MENU_SEPARATOR, "Uncorrected"], selected: 0,
      onChange: () => {},
    });
  });
  afterEach(() => {
    popup.destroy(); // a second destroy() does nothing
    vi.restoreAllMocks();
  });

  it("closes an open menu and stops opening it", () => {
    key(btn, "ArrowDown");
    expect(isMenuOpen()).toBe(true);
    popup.destroy();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(isMenuOpen()).toBe(false);
    expect(btn.hasAttribute("aria-haspopup")).toBe(false);
    expect(btn.hasAttribute("aria-expanded")).toBe(false);
    expect(btn.textContent).toBe("Mac Standard");
    key(btn, "ArrowDown");
    press(btn, "pointerdown", 5);
    btn.click();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(() => popup.setSelected(2)).toThrow(/destroyed/);
    expect(() => popup.setItems(["One"], 0)).toThrow(/destroyed/);
    expect(popup.selected).toBe(0);
    popup.destroy(); // again: nothing to do
  });

  it("takes back the accessible name its label gave the button", () => {
    popup.destroy();
    const labelled = mountPopup(btn, {
      items: ["A", "B"], selected: 0, label: "Unit", onChange: () => {},
    });
    expect(btn.getAttribute("aria-label")).toBe("Unit A");
    labelled.destroy();
    expect(btn.hasAttribute("aria-label")).toBe(false);
    // A name the button already had comes back.
    btn.setAttribute("aria-label", "Before");
    const again = mountPopup(btn, {
      items: ["A", "B"], selected: 0, label: "Unit", onChange: () => {},
    });
    expect(btn.getAttribute("aria-label")).toBe("Unit A");
    again.destroy();
    expect(btn.getAttribute("aria-label")).toBe("Before");
  });

  it("removes every listener it added to the page, mid-press", () => {
    const spies = [window, document].map((t) => ({
      add: vi.spyOn(t, "addEventListener"),
      remove: vi.spyOn(t, "removeEventListener"),
    }));
    press(btn, "pointerdown", 5); // the menu opens; the press goes on
    const added = spies.flatMap((s) => s.add.mock.calls);
    expect(added.map((c) => c[0])).toEqual(expect.arrayContaining([
      "pointerdown", "blur", "pointerup", "pointercancel", "pointermove",
    ]));
    popup.destroy();
    const left = spies.flatMap(({ add, remove }) => add.mock.calls.filter(
      ([type, fn, o]) =>
        !(o as AddEventListenerOptions | undefined)?.signal?.aborted &&
        !remove.mock.calls.some(([t2, fn2, o2]) =>
          t2 === type && fn2 === fn && captures(o2) === captures(o))));
    expect(left).toEqual([]);
  });
});

describe("popup menus and the viewport", () => {
  let btn: HTMLButtonElement;
  let popup: Popup;
  let btnTop = 100;

  beforeEach(() => {
    document.body.textContent = "";
    Object.defineProperty(window, "innerWidth", { value: 640, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 480, configurable: true });
    btn = document.createElement("button");
    document.body.append(btn);
    const proto = HTMLElement.prototype;
    vi.spyOn(proto, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement) { return this.classList.contains("osm-menu") ? 162 : 0; });
    vi.spyOn(proto, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement) { return this.classList.contains("osm-menu") ? 100 : 0; });
    vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement) {
      if (this === btn) return new DOMRect(20, btnTop, 80, 19);
      if (this.classList.contains("osm-menu")) return new DOMRect(
        parseFloat(this.style.left) || 0, parseFloat(this.style.top) || 0,
        100, 162);
      return new DOMRect(0, 0, 0, 0);
    });
    popup = mountPopup(btn, {
      items: Array.from({ length: 10 }, (_, i) => `Item ${i + 1}`),
      selected: 0, onChange: () => {},
    });
  });

  afterEach(() => {
    popup.destroy();
    vi.restoreAllMocks();
  });

  it("caps a tall menu to the viewport", () => {
    Object.defineProperty(window, "innerHeight", { value: 100, configurable: true });
    key(btn, "ArrowDown");
    const m = menu() as HTMLElement;
    expect(m.style.top).toBe("0px");
    expect(m.style.maxHeight).toBe("98px");
    expect(m.style.overflowY).toBe("auto");
    key(m, "Escape");
  });

  it("follows its button on scroll and closes when the button is gone", () => {
    key(btn, "ArrowDown");
    expect((menu() as HTMLElement).style.top).toBe("100px");
    btnTop = 50;
    document.dispatchEvent(new Event("scroll"));
    expect((menu() as HTMLElement).style.top).toBe("50px");
    btn.remove();
    document.dispatchEvent(new Event("scroll"));
    expect(document.querySelector(".osm-menu")).toBeNull();
  });
});

describe("popup keyboard highlight through viewport changes", () => {
  let btn: HTMLButtonElement;
  let popup: Popup;
  const COUNT = 80;
  const SELECTED = 54;
  const CONTENT = COUNT * 16; // 1280px of rows

  beforeEach(() => {
    document.body.textContent = "";
    Object.defineProperty(window, "innerWidth", { value: 420, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 285, configurable: true });
    btn = document.createElement("button");
    document.body.append(btn);
    const proto = HTMLElement.prototype;
    vi.spyOn(proto, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      return this.classList.contains("osm-menu") ? CONTENT + 2 : 0;
    });
    vi.spyOn(proto, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement) {
      return this.classList.contains("osm-menu") ? 100 : 0;
    });
    vi.spyOn(proto, "clientHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      if (!this.classList.contains("osm-menu")) return 0;
      return (parseFloat(this.style.maxHeight) || CONTENT + 2) - 2;
    });
    vi.spyOn(proto, "scrollHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      return this.classList.contains("osm-menu") ? CONTENT : 0;
    });
    vi.spyOn(proto, "clientTop", "get").mockImplementation(function (
      this: HTMLElement) {
      return this.classList.contains("osm-menu") ? 1 : 0;
    });
    vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement) {
      if (this === btn) return new DOMRect(20, 100, 80, 19);
      if (this.classList.contains("osm-menu")) {
        const h = parseFloat(this.style.maxHeight) || CONTENT + 2;
        return new DOMRect(parseFloat(this.style.left) || 0,
                           parseFloat(this.style.top) || 0,
                           parseFloat(this.style.width) || 100, h);
      }
      if (this.parentElement?.classList.contains("osm-menu")) {
        const menu = this.parentElement;
        const row = Array.from(menu.children).indexOf(this);
        return new DOMRect(
          (parseFloat(menu.style.left) || 0) + 1,
          (parseFloat(menu.style.top) || 0) + 1 + row * 16 - menu.scrollTop,
          98, 16);
      }
      return new DOMRect(0, 0, 0, 0);
    });
    popup = mountPopup(btn, {
      items: Array.from({ length: COUNT }, (_, i) => `Item ${i + 1}`),
      selected: SELECTED, onChange: () => {},
    });
  });

  afterEach(() => {
    popup.destroy();
    vi.restoreAllMocks();
  });

  /** Whether row `i` is inside the menu's visible box. */
  const visible = (menu: HTMLElement, i: number): boolean => {
    const box = menu.getBoundingClientRect();
    const top = box.top + menu.clientTop;
    const bottom = top + menu.clientHeight;
    const row = menu.children[i]!.getBoundingClientRect();
    return row.top >= top && row.bottom <= bottom;
  };

  it("keeps the keyboard-highlighted row visible when the menu is resized", () => {
    key(btn, "ArrowDown");
    const menu = document.querySelector(".osm-menu") as HTMLElement;
    key(menu, "End");
    expect(menu.children[COUNT - 1]!.classList.contains("osm-highlight"))
      .toBe(true);
    expect(visible(menu, COUNT - 1)).toBe(true);
    expect(menu.scrollTop).toBe(999);

    Object.defineProperty(window, "innerHeight", { value: 220, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(menu.style.maxHeight).toBe("218px");
    expect(visible(menu, COUNT - 1)).toBe(true);
    expect(menu.scrollTop).toBeGreaterThan(999);
    expect(menu.scrollTop).toBeLessThanOrEqual(CONTENT - menu.clientHeight);
  });

  it("leaves manual menu scrolling alone", () => {
    key(btn, "ArrowDown");
    const menu = document.querySelector(".osm-menu") as HTMLElement;
    key(menu, "End");
    menu.scrollTop = 0;
    menu.dispatchEvent(new Event("scroll"));
    expect(menu.scrollTop).toBe(0);
    // A page scroll that does not move the menu does not pull it back.
    document.dispatchEvent(new Event("scroll"));
    expect(menu.scrollTop).toBe(0);
    // A resize that changes its geometry keeps the highlighted row visible.
    Object.defineProperty(window, "innerHeight", { value: 220, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(visible(menu, COUNT - 1)).toBe(true);
  });
});
