// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { mountTabs } from "./tabs.js";

const TITLES = ["Themes", "Appearance", "Fonts"];

const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));

/** A mouse press on `el` and its release at (x, y). happy-dom lays
 * nothing out, so each tab gets a 60 x 21 box at the origin. */
function press(el: HTMLElement, x: number, y: number): void {
  el.getBoundingClientRect = () => new DOMRect(0, 0, 60, 21);
  const at = (type: string, cx: number, cy: number) =>
    el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, button: 0, pointerId: 1, pointerType: "mouse",
      clientX: cx, clientY: cy,
    }));
  at("pointerdown", 10, 10);
  at("pointerup", x, y);
}

function markup(tabs: number, panels: number): HTMLElement {
  const host = document.createElement("div");
  const list = document.createElement("div");
  list.className = "osm-tablist";
  for (const t of TITLES.slice(0, tabs)) {
    const b = document.createElement("button");
    b.className = "osm-tab";
    b.textContent = t;
    list.append(b);
  }
  const pane = document.createElement("div");
  pane.className = "osm-tab-pane";
  for (let i = 0; i < panels; i++) pane.append(document.createElement("div"));
  host.append(list, pane);
  document.body.append(host);
  return host;
}

describe("mountTabs", () => {
  let host: HTMLElement;
  let chosen: number[];
  const tabs = () => Array.from(host.querySelectorAll<HTMLElement>(".osm-tab"));
  const panels = () =>
    Array.from(host.querySelector(".osm-tab-pane")!.children) as HTMLElement[];

  beforeEach(() => {
    document.body.textContent = "";
    // happy-dom has no pointer capture; trackPress only needs it to exist.
    Element.prototype.setPointerCapture ??= () => {};
    host = markup(3, 3);
    chosen = [];
  });

  const mount = (selected = 1) => mountTabs(host, {
    selected, label: "Appearance", onChange: (i) => chosen.push(i),
  });

  it("pairs each tab with its panel", () => {
    mount();
    expect(host.querySelector(".osm-tablist")!.getAttribute("role"))
      .toBe("tablist");
    tabs().forEach((t, i) => {
      const p = panels()[i]!;
      expect(t.getAttribute("role")).toBe("tab");
      expect(p.getAttribute("role")).toBe("tabpanel");
      expect(t.getAttribute("aria-controls")).toBe(p.id);
      expect(p.getAttribute("aria-labelledby")).toBe(t.id);
    });
  });

  it("shows only the front tab's panel, and makes it the one tab stop", () => {
    const t = mount();
    expect(t.selected).toBe(1);
    expect(tabs().map((b) => b.getAttribute("aria-selected")))
      .toEqual(["false", "true", "false"]);
    expect(tabs().map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    expect(panels().map((p) => p.hidden)).toEqual([true, false, true]);
    expect(chosen).toEqual([]); // the initial tab isn't a change
  });

  it("brings a tab to the front on a release over it", () => {
    mount();
    press(tabs()[2]!, 20, 10);
    expect(chosen).toEqual([2]);
    expect(panels().map((p) => p.hidden)).toEqual([true, true, false]);
    expect(document.activeElement).toBe(tabs()[2]);
  });

  it("cancels a press released outside the tab", () => {
    mount();
    press(tabs()[2]!, 20, 40);
    expect(chosen).toEqual([]);
    expect(tabs()[1]!.getAttribute("aria-selected")).toBe("true");
  });

  it("follows keyboard activation", () => {
    mount();
    tabs()[0]!.click(); // detail 0: Space or Return on the tab
    expect(chosen).toEqual([0]);
  });

  it("moves with the arrow keys, wrapping, and Home and End", () => {
    mount(0);
    const list = host.querySelector(".osm-tablist")!;
    key(tabs()[0]!, "ArrowLeft");
    expect(chosen).toEqual([2]);
    expect(document.activeElement).toBe(tabs()[2]);
    key(tabs()[2]!, "ArrowRight");
    key(tabs()[0]!, "ArrowRight");
    key(list, "End");
    key(list, "Home");
    expect(chosen).toEqual([2, 0, 1, 2, 0]);
  });

  it("selects from code, quietly if asked", () => {
    const t = mount();
    t.select(0, false);
    expect(t.selected).toBe(0);
    expect(chosen).toEqual([]);
    t.select(0);
    expect(chosen).toEqual([]); // already in front
    t.select(2);
    expect(chosen).toEqual([2]);
    expect(() => t.select(3)).toThrow(RangeError);
  });

  it("restores the markup and stops listening on destroy", () => {
    const t = mount(1);
    t.destroy();
    t.destroy(); // again: nothing
    expect(host.classList.contains("osm-tabs")).toBe(false);
    const list = host.querySelector(".osm-tablist")!;
    expect(list.hasAttribute("role")).toBe(false);
    expect(list.hasAttribute("aria-label")).toBe(false);
    for (const tab of tabs()) {
      expect(tab.hasAttribute("role")).toBe(false);
      expect(tab.hasAttribute("aria-selected")).toBe(false);
      expect(tab.hasAttribute("aria-controls")).toBe(false);
      expect(tab.hasAttribute("tabindex")).toBe(false);
      expect(tab.hasAttribute("type")).toBe(false);
      expect(tab.id).toBe("");
    }
    for (const p of panels()) {
      expect(p.hasAttribute("role")).toBe(false);
      expect(p.hasAttribute("aria-labelledby")).toBe(false);
      expect(p.id).toBe("");
      expect(p.hidden).toBe(false);
    }
    key(tabs()[0]!, "ArrowRight");
    expect(chosen).toEqual([]);
    tabs()[2]!.click();
    expect(chosen).toEqual([]);
    press(tabs()[2]!, 20, 10);
    expect(chosen).toEqual([]);
    expect(tabs()[2]!.classList.contains("osm-pressed")).toBe(false);
    expect(() => t.select(0)).toThrow(/destroyed/);
    // The same host can be mounted again.
    const again = mount(0);
    expect(again.selected).toBe(0);
    expect(panels()[0]!.hidden).toBe(false);
    expect(panels()[1]!.hidden).toBe(true);
  });

  it("restores ids, types and hidden states it did not create", () => {
    const list = host.querySelector(".osm-tablist")!;
    const tabsEls = tabs();
    tabsEls[0]!.id = "my-tab";
    tabsEls[1]!.setAttribute("type", "submit");
    panels()[2]!.hidden = true;
    panels()[2]!.id = "my-panel";
    const t = mount(1);
    expect(tabsEls[0]!.getAttribute("aria-controls")).toBe(panels()[0]!.id);
    expect(panels()[2]!.id).toBe("my-panel");
    t.destroy();
    expect(tabsEls[0]!.id).toBe("my-tab");
    expect(tabsEls[1]!.getAttribute("type")).toBe("submit");
    expect(panels()[2]!.hidden).toBe(true);
    expect(panels()[2]!.id).toBe("my-panel");
    expect(list.hasAttribute("role")).toBe(false);
  });

  it("ends a press in progress on destroy", () => {
    const t = mount(1);
    const tab = tabs()[2]!;
    tab.getBoundingClientRect = () => new DOMRect(0, 0, 60, 21);
    tab.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 10, clientY: 10,
    }));
    expect(tab.classList.contains("osm-pressed")).toBe(true);
    t.destroy();
    expect(tab.classList.contains("osm-pressed")).toBe(false);
    tab.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, button: 0, pointerId: 1, clientX: 10, clientY: 10,
    }));
    expect(chosen).toEqual([]);
  });

  it("rejects tabs and panels that don't pair up", () => {
    host = markup(3, 2);
    expect(() => mount(0)).toThrow("3 tabs for 2 panels");
    host = markup(0, 0);
    expect(() => mount(0)).toThrow("0 tabs for 0 panels");
    host = markup(2, 2);
    expect(() => mount(2)).toThrow(RangeError);
    // Nothing was wired before the throw.
    expect(host.querySelector(".osm-tablist")!.hasAttribute("role"))
      .toBe(false);
    expect(host.querySelector(".osm-tab")!.hasAttribute("role")).toBe(false);
  });
});
