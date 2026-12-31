// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountIconView, wrapIconLabel } from "./iconview.js";
import type {
  IconViewOptions, OsmiumIconView,
} from "./iconview.js";

interface Item { readonly id: string; readonly name: string; readonly ip: string }

const items = (n: number): Item[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `id-${i}`, name: `Item ${i}`, ip: `10.0.0.${i}`,
  }));

function size(el: Element, width: number, height: number): void {
  Object.defineProperty(el, "clientWidth", { value: width, configurable: true });
  Object.defineProperty(el, "clientHeight", { value: height, configurable: true });
}

function mount(extra: Partial<IconViewOptions<Item>> = {},
               rows: readonly Item[] = items(10)) {
  const host = document.createElement("div");
  document.body.append(host);
  const log = {
    selected: [] as (string | null)[],
    opened: [] as string[],
    menus: [] as { key: string; x: number; y: number }[],
  };
  const view: OsmiumIconView<Item> = mountIconView<Item>(host, {
    label: "Items",
    key: (it) => it.id,
    name: (it) => it.name,
    icon: (it) => ({ image: `url(icon-${it.name.length % 2}.png)`,
                     label: "Small icon" }),
    detail: (it) => it.ip,
    onSelect: (k) => log.selected.push(k),
    onOpen: (k) => log.opened.push(k),
    onContextMenu: (k, e) =>
      log.menus.push({ key: k, x: e.clientX, y: e.clientY }),
    ...extra,
  });
  const q = <E extends Element = HTMLElement>(s: string) =>
    host.querySelector<E>(s)!;
  const grid = q(".osm-iconview-grid");
  size(grid, 372, 258); // three columns
  view.setRows(rows);
  const tiles = () => Array.from(
    host.querySelectorAll<HTMLElement>(".osm-iv-tile"));
  return { host, view, log, grid, q, tiles };
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
}

beforeEach(() => {
  document.body.textContent = "";
  document.head.innerHTML = "";
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(() => vi.restoreAllMocks());

describe("wrapIconLabel", () => {
  const measure = (s: string) => s.length * 6;

  it("keeps a short name on one line and an empty name blank", () => {
    expect(wrapIconLabel("Hi", 60, measure)).toEqual(["Hi"]);
    expect(wrapIconLabel("", 60, measure)).toEqual([]);
  });

  it("breaks after the last space that fits", () => {
    expect(wrapIconLabel("Long host name", 60, measure))
      .toEqual(["Long host", "name"]);
  });

  it("breaks after a hyphen, period or underscore", () => {
    expect(wrapIconLabel("long-hostname", 60, measure))
      .toEqual(["long-", "hostname"]);
    expect(wrapIconLabel("host.example", 60, measure))
      .toEqual(["host.", "example"]);
    expect(wrapIconLabel("host_name", 48, measure))
      .toEqual(["host_", "name"]);
  });

  it("ends a too-long second line with an ellipsis", () => {
    expect(wrapIconLabel("abcdefghijklmnopqrstuvwxyz", 60, measure))
      .toEqual(["abcdefghij", "klmnopqrs…"]);
  });
});

describe("mountIconView structure", () => {
  it("builds a listbox of option tiles with icons, lines and detail", () => {
    const { host, view, grid, tiles } = mount();
    expect(host.classList.contains("osm-iconview")).toBe(true);
    expect(host.classList.contains("osm-list")).toBe(true);
    expect(grid.getAttribute("role")).toBe("listbox");
    expect(grid.getAttribute("aria-label")).toBe("Items");
    expect(grid.tabIndex).toBe(-1);
    expect(host.querySelector(".osm-scrollbar")).not.toBeNull();
    const el = tiles()[2]!;
    expect(el.getAttribute("role")).toBe("option");
    expect(el.getAttribute("aria-selected")).toBe("false");
    expect(el.getAttribute("aria-label")).toBe("Item 2, 10.0.0.2, Small icon");
    expect(tiles()[0]!.tabIndex).toBe(0); // the first tile is the tab stop
    expect(el.tabIndex).toBe(-1);
    expect(el.querySelector(".osm-iv-icon")!.getAttribute("aria-hidden"))
      .toBe("true");
    expect(el.querySelector(".osm-iv-name")!.textContent).toBe("Item 2");
    expect(el.querySelector(".osm-iv-detail")!.textContent).toBe("10.0.0.2");
    expect(el.querySelectorAll(".osm-iv-line")).toHaveLength(1);
    const icon = el.querySelector(".osm-iv-icon") as HTMLElement;
    expect(icon.style.backgroundImage).toContain("icon-0.png");
    expect(document.head.querySelector("style[data-osmium-icon-view]"))
      .toBeNull();
    expect(view.rows).toHaveLength(10);
  });

  it("hides an omitted icon and a blank detail line", () => {
    const { tiles } = mount({
      icon: () => null,
      detail: (it) => it.id === "id-1" ? "" : it.ip,
    });
    expect((tiles()[0]!.querySelector(".osm-iv-icon") as HTMLElement)
      .hidden).toBe(true);
    expect((tiles()[1]!.querySelector(".osm-iv-detail") as HTMLElement)
      .hidden).toBe(true);
    expect(tiles()[1]!.getAttribute("aria-label")).toBe("Item 1");
  });

  it("uses rowLabel when given and rowClass classes", () => {
    const { tiles } = mount({
      rowLabel: (it) => `${it.name} (${it.id})`,
      rowClass: (it) => it.id.endsWith("1") ? ["new", "dim"] : [],
    });
    expect(tiles()[1]!.getAttribute("aria-label")).toBe("Item 1 (id-1)");
    expect(tiles()[1]!.classList.contains("new")).toBe(true);
    expect(tiles()[0]!.classList.contains("new")).toBe(false);
  });
});

describe("keyed updates", () => {
  it("keeps a tile element for an unchanged row and updates changed fields", () => {
    const start = items(4);
    const { host, view, tiles } = mount({}, start);
    const kept = tiles()[1]!;
    const changed = { ...start[2]!, name: "Renamed", ip: "10.0.0.99" };
    const added = { id: "id-new", name: "New", ip: "10.0.0.200" };
    view.setRows([start[1]!, start[0]!, changed, added]);
    expect(tiles()[0]).toBe(kept);
    expect(tiles()[2]!.querySelector(".osm-iv-name")!.textContent)
      .toBe("Renamed");
    expect(tiles()[2]!.querySelector(".osm-iv-detail")!.textContent)
      .toBe("10.0.0.99");
    expect(tiles()[2]!.getAttribute("aria-label"))
      .toBe("Renamed, 10.0.0.99, Small icon");
    expect(tiles()[3]!.textContent).toContain("New");
    expect(host.querySelectorAll(".osm-iv-tile")).toHaveLength(4);
    expect(Array.from(host.querySelectorAll(".osm-iv-name"))
      .map((n) => n.textContent))
      .toEqual(["Item 1", "Item 0", "Renamed", "New"]);
  });

  it("throws on a duplicate key without changing the rows", () => {
    const { view, tiles } = mount({}, items(3));
    expect(() => view.setRows([items(2)[0]!, items(2)[0]!]))
      .toThrow(/duplicate row key "id-0"/);
    expect(view.rows).toHaveLength(3);
    expect(tiles()).toHaveLength(3);
  });

  it("keeps focus on a tile moved by a reorder and does not notify again", () => {
    const start = items(3);
    const { view, log, tiles } = mount({}, start);
    view.select("id-1", "silent");
    view.focus();
    expect(document.activeElement).toBe(tiles()[1]);
    view.setRows([start[1]!, start[0]!, start[2]!]);
    expect(view.selected).toBe("id-1");
    expect(log.selected).toEqual([]);
    expect(document.activeElement).toBe(tiles()[0]);
    expect(tiles()[0]!.classList.contains("osm-selected")).toBe(true);
    key(document.activeElement!, "Enter");
    expect(log.opened).toEqual(["id-1"]);
  });

  it("keeps the keyboard in the grid when the focused tile is filtered out", () => {
    const all = items(3);
    const { view, log, grid, tiles } = mount({}, all);
    view.select("id-1", "silent");
    view.focus();
    expect(document.activeElement).toBe(tiles()[1]);
    view.setRows([all[0]!, all[2]!]);
    expect(view.selected).toBe("id-1");
    expect(log.selected).toEqual([]);
    expect(document.activeElement).toBe(grid);
    key(grid, "ArrowRight");
    expect(view.selected).toBe("id-0");
    expect(log.selected).toEqual(["id-0"]);
    expect(document.activeElement).toBe(tiles()[0]);
    view.setRows([]);
    expect(view.selected).toBe("id-0");
    expect(document.activeElement).toBe(grid);
    expect(grid.tabIndex).toBe(0);
  });

  it("leaves focus outside the grid alone while rows change", () => {
    const all = items(3);
    const { view, log } = mount({}, all);
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    view.select("id-1", "silent");
    view.setRows([all[2]!, all[0]!]);
    expect(document.activeElement).toBe(outside);
    expect(view.selected).toBe("id-1");
    expect(log.selected).toEqual([]);
  });

  it("refresh re-reads name, class, icon and label", () => {
    let state = "before";
    const { view, tiles } = mount({
      name: () => state,
      rowLabel: () => `label ${state}`,
      rowClass: () => [state],
      icon: () => ({ image: `url(${state}.png)` }),
    }, items(1));
    expect(tiles()[0]!.querySelector(".osm-iv-name")!.textContent).toBe("before");
    expect((tiles()[0]!.querySelector(".osm-iv-icon") as HTMLElement)
      .style.backgroundImage).toContain("before.png");
    state = "after";
    view.refresh();
    expect(tiles()[0]!.querySelector(".osm-iv-name")!.textContent).toBe("after");
    expect(tiles()[0]!.getAttribute("aria-label")).toBe("label after");
    expect(tiles()[0]!.classList.contains("after")).toBe(true);
    expect(tiles()[0]!.classList.contains("before")).toBe(false);
    expect((tiles()[0]!.querySelector(".osm-iv-icon") as HTMLElement)
      .style.backgroundImage).toContain("after.png");
  });
});

describe("selection and keyboard", () => {
  it("selects, reports once, focuses the tile and clears", () => {
    const { view, log, tiles, grid } = mount();
    view.select("id-2");
    expect(view.selected).toBe("id-2");
    expect(log.selected).toEqual(["id-2"]);
    expect(tiles()[2]!.classList.contains("osm-selected")).toBe(true);
    expect(tiles()[2]!.getAttribute("aria-selected")).toBe("true");
    expect(tiles()[2]!.tabIndex).toBe(0);
    expect(tiles()[0]!.tabIndex).toBe(-1);
    view.select("id-2", "silent");
    expect(log.selected).toEqual(["id-2"]);
    view.select("id-2");
    expect(log.selected).toEqual(["id-2"]); // selecting the same reports nothing
    view.focus();
    expect(document.activeElement).toBe(tiles()[2]);
    view.select(null);
    expect(view.selected).toBeNull();
    expect(log.selected).toEqual(["id-2", null]);
    expect(tiles()[0]!.tabIndex).toBe(0);
    expect(grid.getAttribute("role")).toBe("listbox");
  });

  it("keeps a selection whose row is filtered out and shows it again", () => {
    const all = items(4);
    const { view, log, tiles } = mount({}, all);
    view.select("id-3", "silent");
    view.setRows(all.slice(0, 3));
    expect(view.selected).toBe("id-3");
    expect(tiles()[0]!.tabIndex).toBe(0);
    view.setRows(all);
    expect(tiles()[3]!.classList.contains("osm-selected")).toBe(true);
    expect(tiles()[3]!.getAttribute("aria-selected")).toBe("true");
    expect(log.selected).toEqual([]);
  });

  it("moves with the arrow, Home, End and Page keys in a three-column grid", () => {
    const { view, grid, tiles } = mount();
    view.select("id-0", "silent");
    key(tiles()[0]!, "ArrowRight");
    expect(view.selected).toBe("id-1");
    key(tiles()[1]!, "ArrowDown");
    expect(view.selected).toBe("id-4");
    key(tiles()[4]!, "ArrowUp");
    expect(view.selected).toBe("id-1");
    key(tiles()[1]!, "ArrowLeft");
    expect(view.selected).toBe("id-0");
    key(tiles()[0]!, "ArrowLeft"); // at the first tile it stays
    expect(view.selected).toBe("id-0");
    view.select(null, "silent");
    key(tiles()[0]!, "ArrowLeft"); // no selection moves to the last
    expect(view.selected).toBe("id-9");
    key(tiles()[9]!, "Home");
    expect(view.selected).toBe("id-0");
    key(tiles()[0]!, "End");
    expect(view.selected).toBe("id-9");
    key(tiles()[9]!, "PageUp");
    expect(view.selected).toBe("id-3"); // 3 columns x (3 rows - 1)
    key(tiles()[3]!, "PageDown");
    expect(view.selected).toBe("id-9");
    expect(document.activeElement).toBe(tiles()[9]);
  });

  it("type-selects with spaces and opens on Return without repeating", () => {
    const names = ["Apple Pie", "Apple Tart", "Banana"];
    const rows = names.map((name, i) =>
      ({ id: `id-${i}`, name, ip: `10.0.0.${i}` }));
    const { view, log, tiles } = mount({}, rows);
    view.select("id-0", "silent");
    for (const ch of "apple t") key(tiles()[0]!, ch);
    expect(view.selected).toBe("id-1");
    key(tiles()[1]!, "Enter");
    expect(log.opened).toEqual(["id-1"]);
    key(tiles()[1]!, "Enter", { repeat: true });
    expect(log.opened).toEqual(["id-1"]);
  });

  it("reports selection when tabbing into a tile and notifies once", () => {
    const { view, log, tiles } = mount();
    tiles()[0]!.focus();
    expect(view.selected).toBe("id-0");
    expect(log.selected).toEqual(["id-0"]);
  });
});

describe("pointer and menus", () => {
  it("selects and focuses a pressed tile, opens it on double click", () => {
    const { view, log, tiles } = mount();
    const el = tiles()[3]!;
    el.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, button: 0, pointerId: 1,
    }));
    expect(view.selected).toBe("id-3");
    expect(document.activeElement).toBe(el);
    expect(log.selected).toEqual(["id-3"]);
    el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(log.opened).toEqual(["id-3"]);
  });

  it("opens a tile's menu on the Menu key and drops the duplicate event", () => {
    const { view, grid, tiles, log } = mount();
    view.select("id-4", "silent");
    const line = tiles()[4]!.querySelector(".osm-iv-line")!;
    line.getBoundingClientRect = () => new DOMRect(30, 50, 40, 12);
    const e = key(tiles()[4]!, "ContextMenu");
    expect(e.defaultPrevented).toBe(true);
    expect(log.menus).toEqual([{ key: "id-4", x: 30, y: 62 }]);
    const dup = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, clientX: 1, clientY: 2,
    });
    grid.dispatchEvent(dup);
    expect(dup.defaultPrevented).toBe(true);
    expect(log.menus).toHaveLength(1);
    grid.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1,
    }));
    const real = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, clientX: 5, clientY: 6,
    });
    tiles()[4]!.dispatchEvent(real);
    expect(real.defaultPrevented).toBe(true);
    expect(log.menus).toHaveLength(2);
    expect(log.menus[1]).toMatchObject({ x: 5, y: 6 });
    // Empty space is left to the page.
    const empty = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true,
    });
    grid.dispatchEvent(empty);
    expect(empty.defaultPrevented).toBe(false);
    expect(log.menus).toHaveLength(2);
  });
});

describe("reveal, placeholders and destroy", () => {
  it("reveals a tile without selecting it", () => {
    const { view, grid, tiles } = mount();
    const el = tiles()[5]!;
    Object.defineProperty(el, "offsetTop", { value: 300, configurable: true });
    Object.defineProperty(el, "offsetHeight", { value: 72, configurable: true });
    grid.scrollTop = 0;
    view.reveal("id-5");
    expect(grid.scrollTop).toBe(300 + 72 + 14 - 258);
    expect(view.selected).toBeNull();
    grid.scrollTop = 500;
    view.reveal("id-0");
    expect(grid.scrollTop).toBe(0);
  });

  it("shows loading and empty placeholders and updates them in place", () => {
    const { host, view, q } = mount({ emptyText: "No items", loadingText: "Loading…" },
      []);
    const empty = q(".osm-iconview-empty");
    expect(empty.getAttribute("role")).toBe("status");
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toBe("No items");
    view.setLoading("loading");
    expect(empty.textContent).toBe("Loading…");
    view.setLoadingText("Reading…");
    expect(empty.textContent).toBe("Reading…");
    view.setLoading("loaded");
    view.setEmptyText("Nothing here");
    expect(empty.textContent).toBe("Nothing here");
    view.setRows(items(1));
    expect(empty.hidden).toBe(true);
    view.setRows([]);
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toBe("Nothing here");
    expect(host.querySelector(".osm-iv-tile")).toBeNull();
  });

  it("scrolls to the top on request and then to the selection", () => {
    const { view, grid } = mount();
    grid.scrollTop = 200;
    view.setRows(items(10), { scroll: "top" });
    expect(grid.scrollTop).toBe(0);
  });

  it("destroys everything it added and can be mounted again", () => {
    const host = document.createElement("div");
    host.className = "keep";
    document.body.append(host);
    const view = mountIconView<Item>(host, {
      label: "Items", key: (it) => it.id, name: (it) => it.name,
    });
    const first = items(2);
    view.setRows(first);
    expect(host.querySelectorAll(".osm-iv-tile")).toHaveLength(2);
    expect(document.head.querySelector("style[data-osmium-icon-view]"))
      .toBeNull();
    view.destroy();
    expect(host.children).toHaveLength(0);
    expect(host.className).toBe("keep");
    expect(document.head.querySelector("style[data-osmium-icon-view]"))
      .toBeNull();
    expect(() => view.setRows(first)).toThrow(/destroyed/);
    expect(() => mountIconView<Item>(host, {
      label: "Again", key: (it) => it.id, name: (it) => it.name,
    })).not.toThrow();
  });

  it("refuses to mount twice on the same host", () => {
    const { host } = mount();
    expect(() => mountIconView<Item>(host, {
      label: "Again", key: (it) => it.id, name: (it) => it.name,
    })).toThrow(/already has an icon view/);
  });
});
