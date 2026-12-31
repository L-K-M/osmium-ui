// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountListView } from "./listview.js";
import type {
  ListViewColumn, ListViewOptions, OsmiumListView,
} from "./listview.js";

interface Host { readonly ip: string; readonly name: string; readonly ports: number }

const COLUMNS: readonly ListViewColumn[] = [
  { id: "ip", title: "IP", width: 120, sort: "ascending" },
  { id: "name", title: "Name", width: 100, sort: "ascending" },
  { id: "ports", title: "Ports", width: 60, align: "right" },
];

const hosts = (n: number): Host[] =>
  Array.from({ length: n }, (_, i) => ({
    ip: `10.0.0.${i}`, name: `host ${i}`, ports: i,
  }));

function viewHeight(view: Element, h: number): void {
  Object.defineProperty(view, "clientHeight", { value: h,
                                                configurable: true });
}

function mount(extra: Partial<ListViewOptions<Host>> = {},
               withHandler = true) {
  const host = document.createElement("div");
  document.body.append(host);
  const log = {
    selected: [] as (string | null)[],
    menus: [] as { key: string; x: number; y: number; trusted: boolean }[],
  };
  const list: OsmiumListView<Host> = mountListView<Host>(host, {
    label: "Hosts",
    columns: COLUMNS,
    primary: "ip",
    key: (h) => h.ip,
    cell: (h, col) => col.id === "ip" ? h.ip
      : col.id === "name" ? h.name : String(h.ports),
    onSelect: (k) => log.selected.push(k),
    ...(withHandler ? { onContextMenu: (key: string, e: MouseEvent) =>
      log.menus.push({ key, x: e.clientX, y: e.clientY,
                       trusted: e.isTrusted === true }) } : {}),
    ...extra,
  });
  const q = <E extends Element = HTMLElement>(s: string) =>
    host.querySelector<E>(s)!;
  const view = q(".osm-list-view");
  viewHeight(view, 190);
  list.setRows(hosts(20));
  const grid = q(".osm-lv-grid");
  const rowEl = (ip: string) => Array.from(
    host.querySelectorAll<HTMLElement>(".osm-lv-row"))
    .find((r) => r.querySelector(".osm-lv-label")!.textContent === ip)!;
  return { host, list, log, view, grid, rowEl };
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
}

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(() => vi.restoreAllMocks());

describe("reveal", () => {
  it("scrolls a row into view without selecting or reporting it", () => {
    const { list, view, grid } = mount();
    viewHeight(view, 190);
    grid.focus();
    list.reveal("10.0.0.15");
    expect(view.scrollTop).toBe(15 * 19 + 19 - 190);
    expect(list.selected).toBeNull();
    expect(document.activeElement).toBe(grid);

    list.reveal("10.0.0.0");
    expect(view.scrollTop).toBe(0);

    view.scrollTop = 50;
    list.reveal("10.0.0.99");
    expect(view.scrollTop).toBe(50);
  });

  it("scrolls a windowed row into view and gives it elements", () => {
    const { host, list, view } = mount({ rendering: "window" });
    viewHeight(view, 190);
    list.setRows(hosts(300));
    list.reveal("10.0.0.200");
    expect(view.scrollTop).toBe(200 * 19 + 19 - 190);
    expect(Array.from(host.querySelectorAll(".osm-lv-label"))
      .some((r) => r.textContent === "10.0.0.200")).toBe(true);
  });
});

describe("context menu from the keyboard", () => {
  it("opens the selected row's menu on the Menu key at its name", () => {
    const { list, grid, rowEl, log } = mount();
    list.select("10.0.0.6", "silent");
    const label = rowEl("10.0.0.6").querySelector(".osm-lv-label")!;
    label.getBoundingClientRect = () =>
      new DOMRect(40, 60, 80, 18);

    const e = key(grid, "ContextMenu");
    expect(e.defaultPrevented).toBe(true);
    expect(log.menus).toEqual([
      { key: "10.0.0.6", x: 40, y: 78, trusted: false },
    ]);
    expect(log.selected).toEqual([]);
  });

  it("does the same on Shift-F10 and prevents the repeated key", () => {
    const { list, grid, log } = mount();
    list.select("10.0.0.2", "silent");

    const repeat = key(grid, "ContextMenu", { repeat: true });
    expect(repeat.defaultPrevented).toBe(true);
    expect(log.menus).toEqual([]);

    const e = key(grid, "F10", { shiftKey: true });
    expect(e.defaultPrevented).toBe(true);
    expect(log.menus.map((m) => m.key)).toEqual(["10.0.0.2"]);
    expect(log.selected).toEqual([]);
  });

  it("does nothing without a selection or a handler", () => {
    const { grid, log } = mount();
    const e = key(grid, "ContextMenu");
    expect(e.defaultPrevented).toBe(false);
    expect(log.menus).toEqual([]);

    const noHandler = mount({}, false);
    noHandler.list.select("10.0.0.1", "silent");
    const e2 = key(noHandler.grid, "ContextMenu");
    expect(e2.defaultPrevented).toBe(false);
  });

  it("drops the contextmenu event that follows the key once", () => {
    const { host, list, grid, rowEl, log } = mount();
    list.select("10.0.0.6", "silent");
    key(grid, "ContextMenu");
    expect(log.menus).toHaveLength(1);

    const duplicate = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, clientX: 40, clientY: 78,
    });
    grid.dispatchEvent(duplicate);
    expect(duplicate.defaultPrevented).toBe(true);
    expect(log.menus).toHaveLength(1);

    // A press before the next event makes it a real right-click.
    host.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, button: 0, pointerId: 1, clientX: 1, clientY: 1,
    }));
    window.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, button: 0, pointerId: 1, clientX: 1, clientY: 1,
    }));
    const real = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, clientX: 42, clientY: 43,
    });
    rowEl("10.0.0.6").querySelector(".osm-lv-cell")!.dispatchEvent(real);
    expect(real.defaultPrevented).toBe(true);
    expect(log.menus).toHaveLength(2);
    expect(log.menus[1]).toMatchObject({ x: 42, y: 43 });
  });
});
