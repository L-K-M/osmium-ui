// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import {
  MENU_SEPARATOR, isMenuOpen, mountMenuBar, mountPopup, showContextMenu,
} from "./index.js";

const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true,
  }));

const menu = () => document.querySelector(".osm-menu")!;
const items = () =>
  Array.from(menu().querySelectorAll<HTMLElement>(".osm-menu-item"));

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
});

describe("isMenuOpen", () => {
  it("tracks a pop-up menu from opening to closing", () => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "osm-popup";
    document.body.append(btn);
    const popup = mountPopup(btn, {
      items: ["One", "Two", "Three"], selected: 1, onChange: () => {},
    });
    try {
      expect(isMenuOpen()).toBe(false);
      key(btn, "ArrowDown");
      expect(isMenuOpen()).toBe(true);
      key(menu(), "Escape");
      expect(isMenuOpen()).toBe(false);
    } finally {
      popup.destroy();
    }
  });

  it("tracks a menu bar menu and a contextual menu", () => {
    const bar = document.createElement("div");
    document.body.append(bar);
    mountMenuBar(bar, [{
      title: "View", items: () => [{ title: "Show", action: () => {} }],
    }]);
    const title = bar.querySelector<HTMLElement>(".osm-menubar-title")!;
    expect(isMenuOpen()).toBe(false);
    key(title, "Enter");
    expect(isMenuOpen()).toBe(true);
    key(menu(), "Escape");
    expect(isMenuOpen()).toBe(false);

    const ctx = showContextMenu({ x: 20, y: 20 }, [
      { title: "Open", action: () => {} },
    ]);
    expect(isMenuOpen()).toBe(true);
    ctx.close();
    expect(isMenuOpen()).toBe(false);
  });
});

describe("menu item accessible names", () => {
  it("keeps the check mark out of menu bar and contextual item names", () => {
    const bar = document.createElement("div");
    document.body.append(bar);
    mountMenuBar(bar, [{
      title: "View",
      items: () => [
        { title: "Show Balloons", checked: true, action: () => {} },
        MENU_SEPARATOR,
        { title: "Plain", action: () => {} },
      ],
    }]);
    key(bar.querySelector<HTMLElement>(".osm-menubar-title")!, "Enter");
    const [checked, plain] = items();
    expect(checked!.getAttribute("role")).toBe("menuitemcheckbox");
    expect(checked!.getAttribute("aria-checked")).toBe("true");
    expect(checked!.getAttribute("aria-label")).toBe("Show Balloons");
    expect(plain!.getAttribute("aria-label")).toBe("Plain");
    key(menu(), "Escape");

    const ctx = showContextMenu({ x: 10, y: 10 }, [
      { title: "Checked Item", checked: true, action: () => {} },
    ]);
    expect(items()[0]!.getAttribute("aria-label")).toBe("Checked Item");
    ctx.close();
  });

  it("names every pop-up option by its title, current item included", () => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "osm-popup";
    document.body.append(btn);
    const popup = mountPopup(btn, {
      items: ["One", { title: "Two", disabled: true }, "Three"],
      selected: 2, onChange: () => {},
    });
    try {
      key(btn, "ArrowDown");
      const opts = items();
      expect(opts.map((li) => li.getAttribute("role")))
        .toEqual(["option", "option", "option"]);
      expect(opts.map((li) => li.getAttribute("aria-label")))
        .toEqual(["One", "Two", "Three"]);
      expect(opts[2]!.getAttribute("aria-selected")).toBe("true");
      key(menu(), "Escape");
    } finally {
      popup.destroy();
    }
  });
});
