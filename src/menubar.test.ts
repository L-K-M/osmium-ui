// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU_SEPARATOR, mountPopup } from "./controls.js";
import { commandModifier, fitMenuBar, mountMenuBar } from "./menubar.js";
import type { OsmiumMenuBar } from "./menubar.js";

const key = (el: EventTarget, k: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init,
  });
  el.dispatchEvent(e);
  return e;
};

/** Choosing blinks the item, then closes the menu (100 ms). */
const blink = () => new Promise((r) => setTimeout(r, 150));

describe("mountMenuBar", () => {
  let bar: HTMLElement;
  let done: string[];

  beforeEach(() => {
    document.body.textContent = "";
    bar = document.createElement("div");
    document.body.append(bar);
    done = [];
    mountMenuBar(bar, [
      { title: "File", items: () => [
        { title: "Open", action: () => done.push("open") },
        MENU_SEPARATOR,
        { title: "Print" }, // dimmed
        { title: "Quit", action: () => done.push("quit") },
      ] },
      { title: "Edit", items: () => [
        { title: "Undo", action: () => done.push("undo") },
      ] },
      { title: "View", items: () => [
        { title: "Show Toolbar", action: () => done.push("toolbar") },
      ] },
    ]);
  });

  const titles = () =>
    Array.from(bar.querySelectorAll<HTMLElement>(".osm-menubar-title"));
  const menu = () => document.querySelector(".osm-menu");
  const lit = () => menu()?.querySelector(".osm-highlight")?.textContent;

  it("draws titles, items, dimmed items and separators", () => {
    expect(bar.getAttribute("role")).toBe("menubar");
    expect(titles().map((t) => t.textContent))
      .toEqual(["File", "Edit", "View"]);
    key(titles()[0]!, "Enter");
    const lis = Array.from(menu()!.children);
    expect(lis.map((li) => li.getAttribute("role")))
      .toEqual(["menuitem", "separator", "menuitem", "menuitem"]);
    expect(lis[2]!.getAttribute("aria-disabled")).toBe("true");
    expect(titles()[0]!.classList.contains("osm-open")).toBe(true);
    // An open menu keeps the keyboard, even from the next test's bar.
    key(document, "Escape");
  });

  it("moves past separators and dimmed items, then chooses", async () => {
    key(titles()[0]!, "Enter");
    expect(lit()).toBe("Open");
    key(document, "ArrowDown");
    expect(lit()).toBe("Quit");
    // The focused list names the highlighted item to assistive tech.
    const id = menu()!.getAttribute("aria-activedescendant");
    expect(id && document.getElementById(id)?.textContent).toBe("Quit");
    key(document, "ArrowDown");
    expect(lit()).toBe("Open");
    key(document, "ArrowUp");
    key(document, "Enter");
    await blink();
    expect(done).toEqual(["quit"]);
    expect(menu()).toBeNull();
  });

  it("closes its menu and lets keys be once the bar is gone", () => {
    key(titles()[0]!, "Enter");
    bar.remove();
    const e = new KeyboardEvent("keydown", {
      key: "ArrowDown", bubbles: true, cancelable: true,
    });
    document.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
    expect(menu()).toBeNull();
  });

  it("moves between closed titles with the arrow keys, Home and End", () => {
    const [file, edit, view] = titles();
    file!.focus();
    expect(titles().map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    const tabs = () => titles().map((t) => t.tabIndex);
    expect(key(file!, "ArrowRight").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(edit);
    expect(tabs()).toEqual([-1, 0, -1]);
    key(edit!, "ArrowRight");
    expect(document.activeElement).toBe(view);
    expect(tabs()).toEqual([-1, -1, 0]);
    key(view!, "ArrowRight");
    expect(document.activeElement).toBe(file);
    key(file!, "ArrowLeft");
    expect(document.activeElement).toBe(view);
    expect(tabs()).toEqual([-1, -1, 0]);
    key(view!, "ArrowLeft");
    expect(document.activeElement).toBe(edit);
    expect(key(edit!, "Home").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(file);
    expect(key(file!, "End").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(view);
    expect(tabs()).toEqual([-1, -1, 0]);

    // Plain arrows are ours; modifier arrows are left to the browser.
    for (const mod of ["metaKey", "ctrlKey", "altKey"] as const) {
      const e = key(file!, "ArrowRight", { [mod]: true });
      expect(e.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(view);
    }

    // Enter opens the focused title, and Escape gives focus back to it.
    key(edit!, "Home");
    key(edit!, "ArrowRight");
    expect(document.activeElement).toBe(view);
    key(view!, "Enter");
    expect(menu()!.getAttribute("aria-label")).toBe("View");
    expect(lit()).toBe("Show Toolbar");
    expect(document.activeElement).toBe(menu());
    key(document, "Escape");
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(view);
    expect(tabs()).toEqual([-1, -1, 0]);
  });

  it("switches menus with the side arrows and closes on Escape", () => {
    key(titles()[0]!, "ArrowDown");
    key(document, "ArrowRight");
    expect(menu()!.getAttribute("aria-label")).toBe("Edit");
    expect(lit()).toBe("Undo");
    key(document, "Escape");
    expect(menu()).toBeNull();
    expect(titles()[1]!.classList.contains("osm-open")).toBe(false);
  });
});

describe("mountMenuBar.setMenus", () => {
  let bar: HTMLElement;
  let mb: OsmiumMenuBar;
  const titles = () =>
    Array.from(bar.querySelectorAll<HTMLElement>(".osm-menubar-title"));
  const menus = (names: readonly string[]) =>
    names.map((title) => ({ title, items: () => [] as const }));

  beforeEach(() => {
    document.body.textContent = "";
    bar = document.createElement("div");
    document.body.append(bar);
    mb = mountMenuBar(bar, menus(["File", "Edit"]));
  });

  it("keeps keyboard focus on a title when menus are replaced", () => {
    titles()[1]!.focus();
    mb.setMenus(menus(["File", "Edit", "View"]));
    expect(document.activeElement).toBe(titles()[1]);
    expect(titles()[1]!.textContent).toBe("Edit");
    expect(titles().map((t) => t.tabIndex)).toEqual([-1, 0, -1]);

    // Focus stays on the nearest title when the list shrinks.
    mb.setMenus(menus(["Only"]));
    expect(document.activeElement).toBe(titles()[0]);
    expect(titles().map((t) => t.tabIndex)).toEqual([0]);

    // Focus elsewhere is not taken away.
    const field = document.createElement("input");
    document.body.append(field);
    field.focus();
    mb.setMenus(menus(["One", "Two"]));
    expect(document.activeElement).toBe(field);

    // An open menu's title gets it back in the new menus.
    titles()[0]!.focus();
    key(titles()[0]!, "Enter");
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    mb.setMenus(menus(["First", "Second"]));
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(document.activeElement).toBe(titles()[0]);
    expect(titles()[0]!.textContent).toBe("First");

    // Switched menus keep the open menu's index, not the title it opened from.
    mb.setMenus(menus(["File", "Edit"]));
    titles()[0]!.focus();
    key(titles()[0]!, "Enter");
    key(document, "ArrowRight");
    expect(document.querySelector(".osm-menu")!.getAttribute("aria-label"))
      .toBe("Edit");
    mb.setMenus(menus(["New File", "Edit", "Extras"]));
    expect(document.activeElement).toBe(titles()[1]);
    expect(titles()[1]!.textContent).toBe("Edit");
    expect(titles().map((t) => t.tabIndex)).toEqual([-1, 0, -1]);

    // Focus moved out of an open menu stays where it went.
    titles()[0]!.focus();
    key(titles()[0]!, "Enter");
    field.focus();
    mb.setMenus(menus(["One", "Two"]));
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(document.activeElement).toBe(field);
  });
});

describe("menu bar keyboard equivalents", () => {
  let bar: HTMLElement;
  let mb: OsmiumMenuBar;
  let done: string[];
  let pasteOn: boolean;

  /** A keydown as the browser sends it, cancelable. */
  const press = (k: string, mods: KeyboardEventInit = { ctrlKey: true },
                 target: EventTarget = document.body) => {
    const e = new KeyboardEvent("keydown", {
      key: k, bubbles: true, cancelable: true, ...mods,
    });
    target.dispatchEvent(e);
    return e;
  };

  beforeEach(() => {
    document.body.textContent = "";
    document.documentElement.className = "";
    bar = document.createElement("div");
    document.body.append(bar);
    done = [];
    pasteOn = true;
    mb = mountMenuBar(bar, [
      { title: "File", items: () => [
        { title: "Save", key: "S", action: () => done.push("save") },
        { title: "Print", key: "P" }, // dimmed: claims nothing
      ] },
      { title: "Edit", items: () => [
        { title: "Undo", key: "Z", action: () => done.push("undo") },
        { title: "Paste", key: "V", keyDispatch: "browser",
          ...(pasteOn ? { action: () => done.push("paste") } : {}) },
        { title: "Wrap", checked: true, action: () => {} },
      ] },
    ], { commandKey: "control" });
  });

  afterEach(() => vi.restoreAllMocks());

  const titles = () =>
    Array.from(bar.querySelectorAll<HTMLElement>(".osm-menubar-title"));

  it("returns a handle on the bar", () => {
    expect(mb.element).toBe(bar);
  });

  it("draws the key after the command key symbol and names it", () => {
    key(titles()[1]!, "Enter");
    const undo = document.querySelector(".osm-menu-item")!;
    expect(undo.classList.contains("osm-has-key")).toBe(true);
    expect(undo.querySelector(".osm-menu-key")!.textContent).toBe("\u2318Z");
    expect(undo.querySelector(".osm-menu-key")!.getAttribute("aria-hidden"))
      .toBe("true");
    expect(undo.getAttribute("aria-keyshortcuts")).toBe("Control+Z");
    const wrap = document.querySelectorAll(".osm-menu-item")[2]!;
    expect(wrap.getAttribute("role")).toBe("menuitemcheckbox");
    expect(wrap.getAttribute("aria-checked")).toBe("true");
    key(document, "Escape");
  });

  it("runs an enabled item's action and cancels the keystroke", () => {
    const e = press("s");
    expect(done).toEqual(["save"]);
    expect(e.defaultPrevented).toBe(true);
    // The menu's title flashes.
    expect(titles()[0]!.classList.contains("osm-open")).toBe(true);
  });

  it("matches letters in either case but not with Shift or Option", () => {
    press("Z");
    expect(done).toEqual(["undo"]);
    expect(press("Z", { ctrlKey: true, shiftKey: true }).defaultPrevented)
      .toBe(false);
    expect(press("z", { ctrlKey: true, altKey: true }).defaultPrevented)
      .toBe(false);
    expect(press("z", { metaKey: true }).defaultPrevented).toBe(false);
    expect(press("z", {}).defaultPrevented).toBe(false);
    expect(done).toEqual(["undo"]);
  });

  it("leaves unclaimed keys and dimmed items' keys to the browser", () => {
    expect(press("p").defaultPrevented).toBe(false);
    expect(press("t").defaultPrevented).toBe(false);
    expect(done).toEqual([]);
  });

  it("matches Caps Lock and shifted letters by case without Shift", () => {
    press("S", { ctrlKey: true }); // Caps Lock on: uppercase key, no Shift
    expect(done).toEqual(["save"]);
    expect(press("S", { ctrlKey: true, shiftKey: true }).defaultPrevented)
      .toBe(false);
    expect(done).toEqual(["save"]);
  });

  it("matches a non-Latin layout by key position, not accented Latin", () => {
    mb.setMenus([{ title: "File", items: () => [
      { title: "Save", key: "S", action: () => done.push("save") },
      { title: "Export", key: "E", action: () => done.push("export") },
    ] }]);
    expect(press("ы", { ctrlKey: true, code: "KeyS" }).defaultPrevented)
      .toBe(true);
    expect(done).toEqual(["save"]);
    // An accented Latin character is the character typed, not E.
    expect(press("é", { ctrlKey: true, code: "KeyE" }).defaultPrevented)
      .toBe(false);
    expect(press("e", { ctrlKey: true, code: "KeyE" }).defaultPrevented)
      .toBe(true);
    expect(done).toEqual(["save", "export"]);
    // Shift still rejects letters; AltGr/Option and the other modifier too.
    expect(press("Ы", { ctrlKey: true, code: "KeyS", shiftKey: true })
      .defaultPrevented).toBe(false);
    expect(press("ы", { ctrlKey: true, code: "KeyS", altKey: true })
      .defaultPrevented).toBe(false);
    expect(press("ы", { metaKey: true, code: "KeyS" }).defaultPrevented)
      .toBe(false);
    expect(done).toEqual(["save", "export"]);
    // A menu key that is itself a Cyrillic letter matches it directly.
    mb.setMenus([{ title: "File", items: () => [
      { title: "Cyrillic", key: "Ы", action: () => done.push("cyr") },
    ] }]);
    press("ы", { ctrlKey: true, code: "KeyS" });
    expect(done).toEqual(["save", "export", "cyr"]);
  });

  it("prefers exact key matches across menus to the layout fallback", () => {
    const first = vi.fn(() => [
      { title: "One", key: "1", action: () => done.push("1") },
      { title: "Save", key: "S", action: () => done.push("S") },
      { title: "Two", key: "2", action: () => done.push("2") },
    ]);
    const second = vi.fn(() => [
      { title: "Bang", key: "!", action: () => done.push("!") },
      { title: "Cyr", key: "Ы", action: () => done.push("Ы") },
    ]);
    mb.setMenus([
      { title: "First", items: first },
      { title: "Second", items: second },
    ]);
    expect(press("!", { ctrlKey: true, shiftKey: true, code: "Digit1" })
      .defaultPrevented).toBe(true);
    expect(done).toEqual(["!"]);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    first.mockClear();
    second.mockClear();
    press("ы", { ctrlKey: true, code: "KeyS" });
    expect(done).toEqual(["!", "Ы"]);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    first.mockClear();
    second.mockClear();
    const at = press("@", { ctrlKey: true, shiftKey: true, code: "Digit2" });
    expect(at.defaultPrevented).toBe(false);
    expect(done).toEqual(["!", "Ы"]);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    // Shifted non-Latin letters are not a position match either.
    expect(press("Ы", { ctrlKey: true, shiftKey: true, code: "KeyS" })
      .defaultPrevented).toBe(false);
    expect(done).toEqual(["!", "Ы"]);
  });

  it("leaves a dimmed browser-dispatched key alone, unflashed", () => {
    pasteOn = false;
    expect(press("v").defaultPrevented).toBe(false);
    expect(done).toEqual([]);
    expect(titles()[1]!.classList.contains("osm-open")).toBe(false);
  });

  it("builds no menus for a key no item can take", () => {
    const items = vi.fn(() => [{ title: "Save", key: "S", action: () => {} }]);
    mb.setMenus([{ title: "File", items }]);
    // Control-Left moves by words in a text field; it can't be an
    // equivalent, which is one character.
    press("ArrowLeft");
    press("F5");
    expect(items).not.toHaveBeenCalled();
    press("s");
    expect(items).toHaveBeenCalledTimes(1);
  });

  it("leaves a browser-dispatched key to the browser", () => {
    const e = press("v");
    expect(e.defaultPrevented).toBe(false);
    expect(done).toEqual([]);
    expect(titles()[1]!.classList.contains("osm-open")).toBe(true);
  });

  it("skips keys a control handled, alerts and an inert bar", () => {
    const field = document.createElement("textarea");
    document.body.append(field);
    field.addEventListener("keydown", (e) => e.preventDefault(), { once: true });
    press("s", { ctrlKey: true }, field);
    document.documentElement.classList.add("osm-modal");
    press("s");
    document.documentElement.classList.remove("osm-modal");
    bar.setAttribute("inert", "");
    press("s");
    expect(done).toEqual([]);
    bar.removeAttribute("inert");
    press("s", { ctrlKey: true }, field);
    expect(done).toEqual(["save"]);
  });

  it("leaves keys alone while a pop-up menu is open", () => {
    const btn = document.createElement("button");
    document.body.append(btn);
    mountPopup(btn, { items: ["One", "Two"], selected: 0, onChange: () => {} });
    key(btn, " ");
    const menu = document.querySelector<HTMLElement>(".osm-menu")!;
    expect(menu).not.toBeNull();
    // Aimed at the menu, which has the keyboard, or anywhere else: an
    // action (closing the pop-up's window, say) would leave it behind.
    expect(press("s", { ctrlKey: true }, menu).defaultPrevented).toBe(false);
    expect(press("s").defaultPrevented).toBe(false);
    expect(done).toEqual([]);
    expect(titles()[0]!.classList.contains("osm-open")).toBe(false);
    key(menu, "Escape");
    expect(document.querySelector(".osm-menu")).toBeNull();
    press("s");
    expect(done).toEqual(["save"]);
  });

  it("skips keys under a native modal dialog, but not inside one", () => {
    const dialog = document.createElement("dialog");
    const field = document.createElement("input");
    dialog.append(field);
    document.body.append(dialog);
    // happy-dom doesn't match :modal; browsers do after showModal().
    let modal = false;
    const matches = dialog.matches.bind(dialog);
    vi.spyOn(dialog, "matches").mockImplementation(
      (sel: string) => (sel === ":modal" ? modal : matches(sel)));
    // A dialog shown without showModal blocks nothing.
    dialog.show();
    press("s", { ctrlKey: true }, field);
    expect(done).toEqual(["save"]);
    dialog.close();
    dialog.showModal();
    modal = true;
    expect(press("s", { ctrlKey: true }, field).defaultPrevented).toBe(false);
    expect(press("s").defaultPrevented).toBe(false);
    expect(done).toEqual(["save"]);
    // A menu bar in the dialog is the dialog's own.
    dialog.append(bar);
    press("s", { ctrlKey: true }, field);
    expect(done).toEqual(["save", "save"]);
  });

  it("leaves keys aimed inside a menu alone", () => {
    const menu = document.createElement("ul");
    menu.className = "osm-menu";
    const item = document.createElement("li");
    menu.append(item);
    document.body.append(menu);
    expect(press("s", { ctrlKey: true }, item).defaultPrevented).toBe(false);
    expect(done).toEqual([]);
  });

  it("replaces its menus, and their keys, with setMenus", () => {
    mb.setMenus([{ title: "Help", items: () => [
      { title: "Guide", key: "?", action: () => done.push("guide") },
    ] }]);
    expect(titles().map((t) => t.textContent)).toEqual(["Help"]);
    expect(titles()[0]!.tabIndex).toBe(0);
    press("s");
    // A character typed with Shift matches as typed.
    press("?", { ctrlKey: true, shiftKey: true });
    expect(done).toEqual(["guide"]);
  });

  it("closes an open menu when its menus are replaced", () => {
    key(titles()[0]!, "Enter");
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    mb.setMenus([{ title: "Help", items: () => [] }]);
    expect(document.querySelector(".osm-menu")).toBeNull();
  });

  it("rejects an unknown command key", () => {
    expect(() => mountMenuBar(document.createElement("div"), [],
      { commandKey: "hyper" as never })).toThrow(/command key/);
  });
});

describe("menu bar menus in a small or moving viewport", () => {
  let bar: HTMLElement;
  let scroll = 0;
  let titleLeft = 13;

  beforeEach(() => {
    document.body.textContent = "";
    scroll = 0;
    titleLeft = 13;
    Object.defineProperty(window, "innerWidth", { value: 640, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 480, configurable: true });
    bar = document.createElement("div");
    document.body.append(bar);
    mountMenuBar(bar, [{ title: "File", items: () => Array.from(
      { length: 40 }, (_, i) => ({ title: `Item ${i + 1}`, action: () => {} })) }]);
    const proto = HTMLElement.prototype;
    vi.spyOn(proto, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement) { return this.classList.contains("osm-menu") ? 500 : 0; });
    vi.spyOn(proto, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement) { return this.classList.contains("osm-menu") ? 120 : 0; });
    vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement) {
      if (this === bar) return new DOMRect(0, 8 - scroll, 640, 20);
      if (this.classList.contains("osm-menubar-title"))
        return new DOMRect(titleLeft, 8 - scroll, 40, 19);
      if (this.classList.contains("osm-menu")) return new DOMRect(
        parseFloat(this.style.left) || 0, parseFloat(this.style.top) || 0,
        120, 500);
      return new DOMRect(0, 0, 0, 0);
    });
  });

  afterEach(() => vi.restoreAllMocks());

  const open = () => key(document.querySelector(".osm-menubar-title")!, "Enter");
  const menu = () => document.querySelector<HTMLElement>(".osm-menu");

  it("caps a tall menu to the viewport and scrolls it", () => {
    open();
    const m = menu()!;
    expect(m.style.top).toBe("27px");
    expect(m.style.left).toBe("13px");
    expect(m.style.maxHeight).toBe("451px");
    expect(m.style.overflowY).toBe("auto");
    expect(m.style.overflowX).toBe("hidden");
    key(document, "Escape");
  });

  it("keeps clear of the right edge", () => {
    titleLeft = 610;
    open();
    expect(menu()!.style.left).toBe("518px");
    key(document, "Escape");
  });

  it("follows its bar when the page scrolls, and closes when it leaves", () => {
    open();
    scroll = 10;
    document.dispatchEvent(new Event("scroll"));
    expect(menu()!.style.top).toBe("17px");
    scroll = 40;
    document.dispatchEvent(new Event("scroll"));
    expect(menu()).toBeNull();
  });

  it("re-fits when the window becomes shorter", () => {
    open();
    Object.defineProperty(window, "innerHeight", { value: 300, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(menu()!.style.maxHeight).toBe("271px");
    key(document, "Escape");
  });
});

describe("menu bar submenus", () => {
  let bar: HTMLElement;
  let done: string[];
  let subCalls: number;

  beforeEach(() => {
    document.body.textContent = "";
    bar = document.createElement("div");
    document.body.append(bar);
    done = [];
    subCalls = 0;
    mountMenuBar(bar, [
      { title: "File", items: () => [
        { title: "Label", submenu: () => {
          subCalls++;
          return [
            { title: "Red", action: () => done.push("red") },
            { title: "Blue", action: () => done.push("blue") },
          ];
        } },
        { title: "Open", action: () => done.push("open") },
      ] },
    ]);
  });

  const title = () => bar.querySelector<HTMLElement>(".osm-menubar-title")!;
  const root = () => document.querySelector<HTMLElement>(".osm-menu")!;
  const sub = () => document.querySelector<HTMLElement>(".osm-submenu");

  it("opens the submenu with ArrowRight and returns with ArrowLeft", async () => {
    key(title(), "Enter");
    expect(root().children[0]!.getAttribute("aria-haspopup")).toBe("menu");
    expect(root().children[0]!.classList.contains("osm-highlight")).toBe(true);
    key(document, "ArrowRight");
    expect(sub()).not.toBeNull();
    expect(sub()!.getAttribute("aria-label")).toBe("Label");
    expect(root().children[0]!.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(sub());
    expect(sub()!.children[0]!.classList.contains("osm-highlight")).toBe(true);
    key(document, "ArrowLeft");
    expect(sub()).toBeNull();
    expect(root().children[0]!.classList.contains("osm-highlight")).toBe(true);
    expect(document.activeElement).toBe(root());
    key(document, "ArrowRight");
    key(document, "ArrowDown");
    key(document, "Enter");
    await blink();
    expect(done).toEqual(["blue"]);
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(subCalls).toBe(1);
  });

  it("keeps menu switching on the side arrows only at the root", () => {
    mountMenuBar(bar, [
      { title: "File", items: () => [
        { title: "Label", submenu: [{ title: "Red", action: () => {} }] },
      ] },
      { title: "Edit", items: () => [{ title: "Undo", action: () => {} }] },
    ]);
    key(title(), "Enter");
    key(document, "ArrowRight");
    expect(sub()).not.toBeNull();
    key(document, "ArrowRight");
    expect(sub()).not.toBeNull();
    expect(document.querySelectorAll(".osm-menu").length).toBe(2);
    key(document, "ArrowLeft");
    key(document, "ArrowLeft");
    expect(root().getAttribute("aria-label")).toBe("Edit");
    key(document, "Escape");
  });

  it("dims a disabled submenu item and does not open it", () => {
    mountMenuBar(bar, [{ title: "File", items: () => [
      { title: "Nothing", submenu: [{ title: "Dim" }] },
    ] }]);
    key(title(), "Enter");
    const item = root().children[0]!;
    expect(item.getAttribute("aria-disabled")).toBe("true");
    expect(item.classList.contains("osm-has-submenu")).toBe(true);
    expect(item.classList.contains("osm-highlight")).toBe(false);
    key(document, "ArrowRight");
    expect(sub()).toBeNull();
    key(document, "Escape");
  });
});

describe("submenu key equivalents", () => {
  let bar: HTMLElement;
  let done: string[];
  let rootCalls: number[];
  let subCalls: number;

  beforeEach(() => {
    document.body.textContent = "";
    bar = document.createElement("div");
    document.body.append(bar);
    done = [];
    rootCalls = [0, 0];
    subCalls = 0;
    mountMenuBar(bar, [
      { title: "File", items: () => {
        rootCalls[0]!++;
        return [
          { title: "Move to Folder", submenu: () => {
            subCalls++;
            return [
              { title: "Destination 1", key: "D",
                action: () => done.push("dest1") },
              { title: "Browser", key: "V", keyDispatch: "browser",
                action: () => done.push("browser") },
              { title: "Dim", key: "X" },
            ];
          } },
          { title: "Save", key: "S", action: () => done.push("topS") },
        ];
      } },
      { title: "Edit", items: () => {
        rootCalls[1]!++;
        return [{ title: "More", submenu: [
          { title: "Cyr", key: "Ы", action: () => done.push("cyr") },
        ] }];
      } },
    ], { commandKey: "control" });
  });

  const press = (k: string, code: string, extra: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent("keydown", {
      key: k, code, ctrlKey: true, bubbles: true, cancelable: true, ...extra,
    });
    document.body.dispatchEvent(e);
    return e;
  };

  it("runs enabled nested keys once per provider and keeps keyDispatch", () => {
    expect(press("d", "KeyD").defaultPrevented).toBe(true);
    expect(done).toEqual(["dest1"]);
    expect(rootCalls).toEqual([1, 1]);
    expect(subCalls).toBe(1);
    press("d", "KeyD");
    expect(rootCalls).toEqual([2, 2]);
    expect(subCalls).toBe(2);
    const browser = press("v", "KeyV");
    expect(browser.defaultPrevented).toBe(false);
    expect(done).toEqual(["dest1", "dest1"]);
    expect(rootCalls).toEqual([3, 3]);
    expect(subCalls).toBe(3);
    expect(press("x", "KeyX").defaultPrevented).toBe(false);
    expect(rootCalls).toEqual([4, 4]);
    expect(subCalls).toBe(4);
  });

  it("prefers a nested exact match to a top-level position fallback", () => {
    expect(press("ы", "KeyS").defaultPrevented).toBe(true);
    expect(done).toEqual(["cyr"]);
    expect(rootCalls).toEqual([1, 1]);
    expect(subCalls).toBe(1);
  });
});

describe("submenu refit on resize", () => {
  let bar: HTMLElement;
  let vw = 545;
  let vh = 400;

  beforeEach(() => {
    document.body.textContent = "";
    Object.defineProperty(window, "innerWidth", { value: 545, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 400, configurable: true });
    bar = document.createElement("div");
    document.body.append(bar);
    mountMenuBar(bar, [{ title: "File", items: () => [
      { title: "Move to Folder", submenu: () =>
        Array.from({ length: 18 }, (_, i) => ({
          title: `Destination ${i + 1}`, action: () => {},
        })) },
    ] }]);
    const proto = HTMLElement.prototype;
    vi.spyOn(proto, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement) {
      if (this.classList.contains("osm-submenu")) return 144;
      if (this.classList.contains("osm-menu")) return 122;
      return 0;
    });
    vi.spyOn(proto, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      if (this.classList.contains("osm-submenu")) return 290;
      if (this.classList.contains("osm-menu")) return 34;
      return 0;
    });
    vi.spyOn(proto, "clientHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      if (!this.classList.contains("osm-menu")) return 0;
      const natural = this.classList.contains("osm-submenu") ? 290 : 34;
      return (parseFloat(this.style.maxHeight) || natural) - 2;
    });
    vi.spyOn(proto, "scrollHeight", "get").mockImplementation(function (
      this: HTMLElement) {
      if (!this.classList.contains("osm-menu")) return 0;
      return this.classList.contains("osm-submenu") ? 288 : 32;
    });
    vi.spyOn(proto, "clientTop", "get").mockImplementation(function (
      this: HTMLElement) {
      return this.classList.contains("osm-menu") ? 1 : 0;
    });
    vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement) {
      if (this === bar) return new DOMRect(0, 0, vw, 20);
      if (this.classList.contains("osm-menubar-title"))
        return new DOMRect(5, 0, 40, 19);
      if (this.classList.contains("osm-menu")) {
        const sub = this.classList.contains("osm-submenu");
        const h = parseFloat(this.style.maxHeight) || (sub ? 290 : 34);
        return new DOMRect(parseFloat(this.style.left) || 0,
                           parseFloat(this.style.top) || 0,
                           sub ? 144 : 122, h);
      }
      if (this.parentElement?.classList.contains("osm-menu")) {
        const menu = this.parentElement;
        const row = Array.from(menu.children).indexOf(this);
        const sub = menu.classList.contains("osm-submenu");
        return new DOMRect(
          (parseFloat(menu.style.left) || 0) + 1,
          (parseFloat(menu.style.top) || 0) + 1 + row * 16 - menu.scrollTop,
          (sub ? 144 : 122) - 2, 16);
      }
      return new DOMRect(0, 0, 0, 0);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, "innerWidth", { value: 545, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 400, configurable: true });
  });

  it("refits the submenu into a shrunk viewport and keeps its row visible", () => {
    key(bar.querySelector(".osm-menubar-title")!, "Enter");
    key(document, "ArrowRight");
    key(document, "ArrowUp");
    const sub = document.querySelector<HTMLElement>(".osm-submenu")!;
    expect(sub).not.toBeNull();
    expect(parseFloat(sub.style.left)).toBe(127);
    expect(sub.querySelector(".osm-highlight")!.textContent)
      .toBe("Destination 18");

    vw = 224; vh = 150;
    Object.defineProperty(window, "innerWidth", { value: 224, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 150, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(parseFloat(sub.style.left)).toBe(0);
    expect(parseFloat(sub.style.left) + 144).toBeLessThanOrEqual(224);
    expect(parseFloat(sub.style.top)).toBe(0);
    expect(sub.style.maxHeight).toBe("148px");
    const box = sub.getBoundingClientRect();
    const row = sub.querySelector(".osm-highlight")!.getBoundingClientRect();
    expect(row.top).toBeGreaterThanOrEqual(box.top + sub.clientTop);
    expect(row.bottom).toBeLessThanOrEqual(box.top + sub.clientTop + sub.clientHeight);
    key(document, "Escape");
  });
});

describe("fitMenuBar", () => {
  it("keeps exact measured spacing when it fits", () => {
    const widths = [36, 22, 24, 31, 28];
    expect(fitMenuBar(widths, 0)).toEqual({ firstPen: 14, gap: 13, pad: 9 });
    expect(fitMenuBar(widths, 216)).toEqual({ firstPen: 14, gap: 13, pad: 9 });
    expect(fitMenuBar(widths, 215).gap).toBeLessThan(13);
  });

  it("closes gaps and padding to fit a narrow bar", () => {
    const widths = [36, 22, 24, 31, 28];
    const fit = fitMenuBar(widths, 180);
    const right = fit.firstPen + 141 + 4 * fit.gap + fit.pad;
    expect(right).toBeLessThanOrEqual(180);
    expect(fit.gap).toBeLessThan(13);
    expect(fit.pad).toBeLessThanOrEqual(fit.gap);
    expect(fit.firstPen - fit.pad).toBeGreaterThanOrEqual(0);
    const p = fitMenuBar(widths, 170);
    expect(p.firstPen + 141 + 4 * p.gap + p.pad).toBeLessThanOrEqual(170);
    const min = fitMenuBar(widths, 160);
    expect(min.gap).toBe(4);
    expect(min.pad).toBe(2);
    expect(min.firstPen + 141 + 4 * min.gap + min.pad).toBeGreaterThan(160);
    const tiny = fitMenuBar(widths, 120);
    expect(tiny).toEqual(min);
  });

  it("never lets a title box cover its neighbour's letters", () => {
    const widths = [24, 14, 16, 38, 43, 20];
    for (const width of [300, 256, 240, 220, 200, 160, 120, 80]) {
      const f = fitMenuBar(widths, width);
      expect(f.gap).toBeGreaterThanOrEqual(4);
      expect(f.pad).toBeGreaterThanOrEqual(2);
      expect(f.gap).toBeGreaterThanOrEqual(f.pad);
      let pen = f.firstPen;
      let total = 0;
      for (const w of widths) {
        const left = pen - f.pad;
        const right = pen + w + f.pad;
        const nextText = pen + w + f.gap;
        expect(left).toBeGreaterThanOrEqual(0);
        // The box ends before the next title's text and the next box
        // starts after this title's text.
        expect(right).toBeLessThanOrEqual(nextText);
        expect(nextText - f.pad).toBeGreaterThanOrEqual(pen + w);
        pen = nextText;
        total = right;
      }
      if (f.firstPen === 14 && f.gap === 13 && f.pad === 9)
        expect(total).toBeGreaterThan(0);
    }
  });

  it("uses normal spacing for no titles or an unmeasured bar", () => {
    expect(fitMenuBar([], 10)).toEqual({ firstPen: 14, gap: 13, pad: 9 });
    expect(fitMenuBar([40, 40], 0)).toEqual({ firstPen: 14, gap: 13, pad: 9 });
    expect(fitMenuBar([40, 40], 500)).toEqual({ firstPen: 14, gap: 13, pad: 9 });
  });

  it("disconnects its ResizeObserver when the bar leaves the page", () => {
    const disconnect = vi.fn();
    class RO {
      observe() {}
      unobserve() {}
      disconnect() { disconnect(); }
    }
    vi.stubGlobal("ResizeObserver", RO);
    try {
      const bar = document.createElement("div");
      document.body.append(bar);
      mountMenuBar(bar, [{ title: "File", items: () => [] }]);
      bar.remove();
      document.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("menu bar layout repositions an open menu", () => {
  it("moves the menu with its title when a resize relayouts the bar", () => {
    let roCb: (() => void) | null = null;
    class RO {
      constructor(cb: ResizeObserverCallback) {
        roCb = () => cb([], this as unknown as ResizeObserver);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", RO);
    const ctx = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue({
        font: "",
        measureText: (text: string) => ({ width: [...text].length * 8 }),
      } as unknown as CanvasRenderingContext2D);
    try {
      let barW = 480;
      const bar = document.createElement("div");
      bar.style.cssText = "position:fixed;left:0;top:0;right:0";
      document.body.append(bar);
      Object.defineProperty(bar, "clientWidth", {
        get: () => barW, configurable: true,
      });
      bar.getBoundingClientRect = () => new DOMRect(0, 0, barW, 20);
      mountMenuBar(bar, ["File", "Edit", "View", "Organize", "Window", "Help"]
        .map((title) => ({ title, items: () => [] })));
      const titles = Array.from(
        bar.querySelectorAll<HTMLElement>(".osm-menubar-title"));
      for (const t of titles)
        t.getBoundingClientRect = () => new DOMRect(
          parseFloat(t.style.left) || 0, 0,
          parseFloat(t.style.width) || 0, 19);
      key(titles[2]!, "Enter");
      const menu = document.querySelector<HTMLElement>(".osm-menu")!;
      expect(menu.style.left).toBe(`${parseFloat(titles[2]!.style.left)}px`);
      const wideLeft = menu.style.left;

      barW = 300; roCb!();
      const at300 = menu.style.left;
      expect(at300).toBe(`${parseFloat(titles[2]!.style.left)}px`);
      expect(at300).not.toBe(wideLeft);
      barW = 280; roCb!();
      const at280 = menu.style.left;
      expect(at280).toBe(`${parseFloat(titles[2]!.style.left)}px`);
      expect(at280).not.toBe(at300);
      barW = 480; roCb!();
      expect(menu.style.left).toBe(wideLeft);
      key(document, "Escape");
    } finally {
      ctx.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe("destroy", () => {
  it("closes its menu, removes titles and listeners, and refuses setMenus", () => {
    document.body.textContent = "";
    const bar = document.createElement("div");
    document.body.append(bar);
    const done: string[] = [];
    const mb = mountMenuBar(bar, [{ title: "File", items: () => [
      { title: "Save", key: "S", action: () => done.push("save") },
    ] }], { commandKey: "control" });
    key(bar.querySelector(".osm-menubar-title")!, "Enter");
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    mb.destroy();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(bar.querySelectorAll(".osm-menubar-title").length).toBe(0);
    expect(bar.classList.contains("osm-menubar")).toBe(false);
    expect(bar.hasAttribute("role")).toBe(false);
    expect(() => mb.setMenus([])).toThrow(/destroyed/);
    document.body.dispatchEvent(new KeyboardEvent("keydown", {
      key: "s", ctrlKey: true, bubbles: true, cancelable: true,
    }));
    expect(done).toEqual([]);
    expect(() => mb.destroy()).not.toThrow();
  });
});

describe("commandModifier", () => {
  it("is Command on Apple platforms and Control elsewhere", () => {
    expect(commandModifier("MacIntel")).toBe("meta");
    expect(commandModifier("iPad")).toBe("meta");
    expect(commandModifier("Win32")).toBe("control");
    expect(commandModifier("Linux x86_64")).toBe("control");
  });
});
