// @vitest-environment happy-dom
// A Window menu of open windows, and OsmiumWindow.active.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU_SEPARATOR } from "./controls.js";
import { mountMenuBar } from "./menubar.js";
import { mountWindow } from "./window.js";
import type { OsmiumWindow } from "./window.js";
import { windowMenu, windowMenuItems } from "./windowmenu.js";
import type { WindowMenuEntry } from "./windowmenu.js";

const key = (el: EventTarget, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
const blink = () => new Promise((r) => setTimeout(r, 150));

let bar: HTMLElement;
let done: string[];
let entries: WindowMenuEntry[];
let error: ReturnType<typeof vi.spyOn>;
const windows: OsmiumWindow[] = [];

beforeEach(() => {
  document.body.textContent = "";
  document.documentElement.className = "";
  bar = document.createElement("div");
  document.body.append(bar);
  done = [];
  entries = [
    { title: "Report", active: false, activate: () => done.push("report") },
    { title: "Read Me", active: true, activate: () => done.push("readme") },
    { title: "Closed", active: false },
  ];
  mountMenuBar(bar, [
    { title: "File", items: () => [{ title: "Quit", action: () => {} }] },
    windowMenu(() => entries),
  ]);
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  key(document, "Escape");
  for (const w of windows) w.destroy();
  windows.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  error.mockRestore();
});

const titles = () =>
  Array.from(bar.querySelectorAll(".osm-menubar-title"));
const menu = () => document.querySelector(".osm-menu");
const items = () => Array.from(menu()!.querySelectorAll(".osm-menu-item"));

describe("windowMenu", () => {
  it("lists the windows with a check on the active one and calls activate", async () => {
    expect(titles().map((t) => t.textContent)).toEqual(["File", "Window"]);
    key(titles()[1]!, "Enter");
    expect(items().map((i) => i.textContent))
      .toEqual(["Report", "Read Me", "Closed"]);
    expect(items().map((i) => i.getAttribute("role")))
      .toEqual(["menuitemcheckbox", "menuitemcheckbox", "menuitemcheckbox"]);
    expect(items().map((i) => i.getAttribute("aria-checked")))
      .toEqual(["false", "true", "false"]);
    expect(items()[2]!.getAttribute("aria-disabled")).toBe("true");
    key(document, "Enter"); // highlights Report
    key(document, "Enter");
    await blink();
    expect(done).toEqual(["report"]);
    expect(menu()).toBeNull();
  });

  it("builds its items each time the menu opens", () => {
    key(titles()[1]!, "Enter");
    expect(items().map((i) => i.textContent)).toHaveLength(3);
    key(document, "Escape");
    entries = [
      { title: "Read Me", active: false, activate: () => done.push("readme") },
      { title: "Foolscap", active: true, activate: () => done.push("fool") },
    ];
    key(titles()[1]!, "Enter");
    expect(items().map((i) => i.textContent)).toEqual(["Read Me", "Foolscap"]);
    expect(items().map((i) => i.getAttribute("aria-checked")))
      .toEqual(["false", "true"]);
  });

  it("has a custom title and windowMenuItems can follow other commands", () => {
    key(titles()[1]!, "Escape");
    const custom = windowMenu(() => entries, "Open Windows");
    expect(custom.title).toBe("Open Windows");
    expect(windowMenuItems(() => entries).map((i) => i.title))
      .toEqual(["Report", "Read Me", "Closed"]);
    bar.textContent = "";
    mountMenuBar(bar, [{
      title: "Window",
      items: () => [
        { title: "Close", action: () => done.push("close") },
        MENU_SEPARATOR,
        ...windowMenuItems(() => entries),
      ],
    }]);
    key(titles()[0]!, "Enter");
    expect(items().map((i) => i.textContent))
      .toEqual(["Close", "Report", "Read Me", "Closed"]);
  });
});

describe("OsmiumWindow.active", () => {
  it("follows setActive and page activation", () => {
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    const el = document.createElement("div");
    document.body.append(el);
    const w = mountWindow(el, { title: "Settings", activation: "manual" });
    windows.push(w);
    expect(w.active).toBe(true);
    w.setActive(false);
    expect(w.active).toBe(false);
    expect(el.classList.contains("osm-inactive")).toBe(true);
    w.setActive(true);
    expect(w.active).toBe(true);

    const el2 = document.createElement("div");
    document.body.append(el2);
    const w2 = mountWindow(el2, { title: "Paged" });
    windows.push(w2);
    expect(w2.active).toBe(true);
    hasFocus.mockReturnValue(false);
    window.dispatchEvent(new Event("blur"));
    expect(w2.active).toBe(false);
    hasFocus.mockReturnValue(true);
    window.dispatchEvent(new Event("focus"));
    expect(w2.active).toBe(true);
  });
});
