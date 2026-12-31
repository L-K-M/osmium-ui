// @vitest-environment happy-dom
// happy-dom lays nothing out: every box is at the origin and 0 tall, so
// these tests stub the view's height where paging or scrolling matters,
// and treat client y as a position inside the rows (the view's top is
// 0). Pixels, fonts and the look are checked in a browser instead (see
// the CHANGELOG).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  growWidths, mountListView, sortDirection, stayingRows,
} from "./listview.js";
import type {
  DisclosureState, ListViewColumn, ListViewOptions, OsmiumListView,
} from "./listview.js";
import { trackPress } from "./controls.js";

const ROW_H = 19;

interface Host { readonly ip: string; readonly name: string; ports: number }

const COLUMNS: readonly ListViewColumn[] = [
  { id: "fav", title: "Fav.", width: 24 },
  { id: "ip", title: "IP", width: 120, sort: "ascending" },
  { id: "name", title: "Name", width: 100, sort: "ascending" },
  { id: "ports", title: "Ports", width: 60, sort: "descending",
    align: "right" },
];

const hosts = (n: number, from = 0): Host[] =>
  Array.from({ length: n }, (_, i) => ({
    ip: `10.0.0.${from + i}`, name: `host ${from + i}`, ports: i,
  }));

/** A list of hosts whose "fav" cells hold a star button (native click)
 * that records its presses. */
function mount(extra: Partial<ListViewOptions<Host>> = {},
               rows: readonly Host[] = hosts(20)) {
  const host = document.createElement("div");
  document.body.append(host);
  const log = {
    selected: [] as (string | null)[], opened: [] as string[],
    starred: [] as string[], cellCalls: [] as string[],
    released: [] as Node[], sorts: [] as unknown[],
  };
  const list: OsmiumListView<Host> = mountListView<Host>(host, {
    label: "Hosts",
    columns: COLUMNS,
    primary: "ip",
    key: (h) => h.ip,
    cell(h, col, _w, current) {
      log.cellCalls.push(`${h.ip}/${col.id}`);
      if (col.id !== "fav") {
        return col.id === "ip" ? h.ip : col.id === "name" ? h.name
          : String(h.ports);
      }
      const b = (current as HTMLButtonElement | null) ??
        Object.assign(document.createElement("button"), { type: "button" });
      if (!current) b.addEventListener("click", () => log.starred.push(h.ip));
      b.tabIndex = -1;
      b.textContent = "*";
      return b;
    },
    release: (n) => log.released.push(n),
    onSelect: (k) => log.selected.push(k),
    onOpen: (k) => log.opened.push(k),
    onSort: (s) => log.sorts.push(s),
    ...extra,
  });
  const q = <E extends Element = HTMLElement>(s: string) =>
    host.querySelector<E>(s)!;
  const view = q(".osm-list-view");
  // Ten rows show; tests that page or scroll set their own.
  viewHeight(view, 190);
  list.setRows(rows);
  const grid = q(".osm-lv-grid");
  const rowEls = () =>
    Array.from(host.querySelectorAll<HTMLElement>(".osm-lv-row"));
  const rowEl = (ip: string) => rowEls().find((r) =>
    r.querySelector(".osm-lv-label")!.textContent === ip)!;
  return { host, list, log, view, grid, rowEls, rowEl, q };
}

function viewHeight(view: Element, h: number): void {
  Object.defineProperty(view, "clientHeight", { value: h,
                                                configurable: true });
}

function pointer(el: Element, type: string, y: number,
                 init: PointerEventInit = {}): PointerEvent {
  const e = new PointerEvent(type, {
    bubbles: true, cancelable: true, button: 0, pointerId: 1,
    pointerType: "mouse", clientX: 10, clientY: y, ...init,
  });
  el.dispatchEvent(e);
  return e;
}

function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
}

/** Rows' keys in DOM order. */
const order = (els: HTMLElement[]) =>
  els.map((r) => r.querySelector(".osm-lv-label")!.textContent);

/** Longer than SCROLL_SETTLE_MS (100): a touch sooner after a run of
 * scrolls only stops the coasting list. */
const settle = () => new Promise((r) => setTimeout(r, 150));

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(() => vi.restoreAllMocks());

describe("mountListView structure", () => {
  it("builds headers with valid grid semantics", () => {
    const { host, grid, q } = mount({ sort: { column: "ports",
                                              order: "normal" } });
    const heads = Array.from(host.querySelectorAll('[role="columnheader"]'));
    expect(heads.map((h) => h.textContent)).toEqual(
      ["Fav.", "IP", "Name", "Ports"]);
    // Sortable columns have buttons; others plain titles.
    expect(heads.map((h) => h.querySelector("button") !== null))
      .toEqual([false, true, true, true]);
    expect(q('[data-column="ports"]').getAttribute("aria-sort"))
      .toBe("descending");
    expect(q('[data-column="ports"]').dataset["align"]).toBe("right");
    expect(q('[data-column="ip"]').classList.contains("osm-lv-primary"))
      .toBe(true);
    // The grid owns rows only: the sort order button and the
    // placeholder live beside it.
    expect(grid.contains(q(".osm-lv-sortdir"))).toBe(false);
    expect(grid.contains(q(".osm-lv-empty"))).toBe(false);
    expect(grid.getAttribute("role")).toBe("grid");
    expect(q(".osm-lv-heads").getAttribute("role")).toBe("row");
    for (const r of Array.from(host.querySelectorAll(".osm-lv-row"))) {
      expect(r.getAttribute("role")).toBe("row");
      expect(Array.from(r.children).every((c) =>
        c.getAttribute("role") === "gridcell")).toBe(true);
    }
  });

  it("gives an icon's meaning to assistive technology", () => {
    const { rowEl } = mount({ icon: (h) => ({
      image: "url(x.png)", label: h.ports % 2 ? "Printer" : "Camera" }) });
    const icon = rowEl("10.0.0.1").querySelector(".osm-lv-icon")!;
    expect(icon.getAttribute("role")).toBe("img");
    expect(icon.getAttribute("aria-label")).toBe("Printer");
  });

  it("scopes an icon first shown later to its own list", () => {
    const icon = (h: Host) => ({ image: `url(i${h.ports}.png)`, label: "x" });
    const a = mount({ icon }, hosts(1));
    mount({ icon }, hosts(1));
    a.list.setRows(hosts(2));
    const at = a.host.dataset["osmLv"];
    const img = a.rowEl("10.0.0.1").querySelector(".osm-lv-icon")!;
    const cls = Array.from(img.classList).find((c) => /^osm-lv-i\d/.test(c));
    const sheet = document.querySelector<HTMLStyleElement>(
      `style[data-osmium-list-view="osm-lv-${at}"]`)!.sheet!;
    const rule = Array.from(sheet.cssRules).find((r) =>
      (r as CSSStyleRule).selectorText.endsWith(`.${cls}`)) as CSSStyleRule;
    expect(rule.selectorText).toContain(`[data-osm-lv="${at}"]`);
  });

  it("uses an accessible document sheet when its own sheet is blocked", () => {
    vi.spyOn(HTMLStyleElement.prototype, "sheet", "get")
      .mockReturnValue(null);
    const donorRules: CSSStyleRule[] = [];
    const donor = {
      cssRules: donorRules,
      disabled: false,
      media: { mediaText: "" },
      insertRule(cssText: string, index: number) {
        const rule = { cssText, selectorText: cssText.split(" {")[0],
                       style: {} as Record<string, string> };
        donorRules.splice(index, 0, rule as unknown as CSSStyleRule);
        return index;
      },
      deleteRule(index: number) { donorRules.splice(index, 1); },
    } as unknown as CSSStyleSheet;
    Object.defineProperty(document, "styleSheets", {
      value: [donor], configurable: true });
    try {
      const { list } = mount({ rowHeight: 23, icon: () => ({
        image: "url(icon.png)", label: "host" }) }, hosts(2));
      const width = donorRules.find((r) => r.selectorText.endsWith(".osm-lv-c0"));
      const last = donorRules.find((r) =>
        r.selectorText.endsWith(".osm-lv-head.osm-lv-c3"));
      const row = donorRules.find((r) => r.selectorText.endsWith(".osm-lv-row"));
      const cell = donorRules.find((r) => r.selectorText.endsWith(".osm-lv-cell"));
      const icon = donorRules.find((r) => /\.osm-lv-i\d+$/.test(r.selectorText));
      expect(width?.selectorText).toContain(".osm-listview[data-osm-lv=");
      expect(width?.style.width).toBe("24px");
      expect(last?.style.minWidth).toBe("75px");
      expect(row?.style.height).toBe("23px");
      expect(cell?.style.height).toBe("22px");
      expect(icon?.style.backgroundImage).toBe("url(icon.png)");
      list.destroy();
      expect(donorRules).toEqual([]);
    } finally {
      delete (document as { styleSheets?: unknown }).styleSheets;
    }
  });

  it("uses an unconditional sheet ahead of a matching conditional one", () => {
    vi.spyOn(HTMLStyleElement.prototype, "sheet", "get")
      .mockReturnValue(null);
    const fakeSheet = (mediaText: string) => {
      const rules: CSSStyleRule[] = [];
      const sheet = {
        cssRules: rules,
        disabled: false,
        media: { mediaText },
        insertRule(cssText: string, index: number) {
          const rule = { cssText, selectorText: cssText.split(" {")[0],
                         style: {} as Record<string, string> };
          rules.splice(index, 0, rule as unknown as CSSStyleRule);
          return index;
        },
        deleteRule(index: number) { rules.splice(index, 1); },
      } as unknown as CSSStyleSheet;
      return { rules, sheet };
    };
    const unconditional = fakeSheet("");
    const conditional = fakeSheet("(min-width: 800px)");
    Object.defineProperty(document, "styleSheets", {
      value: [unconditional.sheet, conditional.sheet], configurable: true });
    vi.spyOn(window, "matchMedia").mockReturnValue(
      { matches: true } as MediaQueryList);
    try {
      const first = mount({ rowHeight: 23 }, hosts(1));
      const second = mount({ rowHeight: 24 }, hosts(1));
      const firstSeq = first.host.dataset["osmLv"];
      const secondSeq = second.host.dataset["osmLv"];
      const forList = (seq: string) => unconditional.rules.filter((r) =>
        r.selectorText.includes(`[data-osm-lv="${seq}"]`));
      expect(conditional.rules).toEqual([]);
      expect(forList(firstSeq!).length).toBeGreaterThan(0);
      expect(forList(secondSeq!).length).toBeGreaterThan(0);
      first.list.destroy();
      expect(forList(firstSeq!)).toEqual([]);
      expect(forList(secondSeq!).length).toBeGreaterThan(0);
      second.list.destroy();
      expect(unconditional.rules).toEqual([]);
    } finally {
      delete (document as { styleSheets?: unknown }).styleSheets;
    }
  });

  it("rejects bad options", () => {
    const host = document.createElement("div");
    const base = { label: "x", key: (h: Host) => h.ip, cell: () => "" };
    expect(() => mountListView(host, { ...base, columns: [] })).toThrow();
    expect(() => mountListView(host, { ...base,
      columns: [COLUMNS[0]!, COLUMNS[0]!] })).toThrow(/duplicate column/);
    expect(() => mountListView(host, { ...base, columns: COLUMNS,
      primary: "nope" })).toThrow(/primary/);
    expect(() => mountListView(host, { ...base, columns: COLUMNS,
      sort: { column: "fav", order: "normal" } })).toThrow(/doesn't sort/);
    expect(() => mountListView(host, { ...base, columns: [
      { id: "a", title: "A", width: 20, minWidth: 30 }] })).toThrow(/minWidth/);
    expect(() => mountListView(host, { ...base, columns: [
      { id: "a", title: document.createElement("i"), width: 20 }] }))
      .toThrow(/label/);
  });
});

describe("keyed rows", () => {
  it("keeps elements, cell nodes and the selection by key", () => {
    const { list, log, rowEl, rowEls, grid } = mount();
    list.select("10.0.0.3", "silent");
    const el3 = rowEl("10.0.0.3");
    const star3 = el3.querySelector("button");
    log.cellCalls.length = 0;

    const rows = hosts(20);
    const next = [...hosts(2, 100), ...rows.reverse()];
    list.setRows(next);
    expect(order(rowEls())).toEqual(next.map((h) => h.ip));
    expect(rowEl("10.0.0.3")).toBe(el3);
    expect(el3.querySelector("button")).toBe(star3);
    expect(el3.classList.contains("osm-selected")).toBe(true);
    expect(grid.getAttribute("aria-activedescendant")).toBe(el3.id);
    expect(list.selected).toBe("10.0.0.3");
    expect(log.selected).toEqual([]);
  });

  it("renders only new and changed rows, and all on refresh", () => {
    const rows = hosts(5);
    const { list, log } = mount({}, rows);
    log.cellCalls.length = 0;
    const changed = { ...rows[2]!, name: "renamed" };
    list.setRows([rows[0]!, rows[1]!, changed, rows[3]!, rows[4]!]);
    expect(new Set(log.cellCalls.map((c) => c.split("/")[0])))
      .toEqual(new Set(["10.0.0.2"]));
    log.cellCalls.length = 0;
    list.refresh();
    expect(log.cellCalls.length).toBe(5 * COLUMNS.length);
  });

  it("passes the current node back and releases what leaves", () => {
    const rows = hosts(3);
    const { list, log, rowEl, host } = mount({}, rows);
    const star = rowEl("10.0.0.1").querySelector("button")!;
    list.refresh();
    expect(rowEl("10.0.0.1").querySelector("button")).toBe(star);
    expect(log.released).toEqual([]);
    list.setRows([rows[0]!, rows[2]!]);
    expect(log.released).toEqual([star]);
    list.destroy();
    expect(log.released.length).toBe(3);
    expect(host.children.length).toBe(0);
    expect(() => list.setRows(rows)).toThrow(/destroyed/);
  });

  it("updates row classes", () => {
    let stale = new Set(["10.0.0.1"]);
    const { list, rowEl } = mount({ rowClass: (h) =>
      stale.has(h.ip) ? ["app-stale"] : [] }, hosts(3));
    expect(rowEl("10.0.0.1").classList.contains("app-stale")).toBe(true);
    stale = new Set(["10.0.0.2"]);
    list.refresh();
    expect(rowEl("10.0.0.1").classList.contains("app-stale")).toBe(false);
    expect(rowEl("10.0.0.2").classList.contains("app-stale")).toBe(true);
  });

  it("throws on a duplicate key and leaves the rows as they were", () => {
    const { list, rowEls } = mount({}, hosts(3));
    expect(() => list.setRows([...hosts(3), hosts(1)[0]!]))
      .toThrow(/duplicate row key "10.0.0.0"/);
    expect(rowEls().length).toBe(3);
  });

  it("moves one element for a sorted insert", () => {
    const { list, q } = mount({}, hosts(200));
    const rowsEl = q(".osm-lv-rows");
    const spy = vi.spyOn(rowsEl, "insertBefore");
    list.setRows([...hosts(100), ...hosts(1, 500), ...hosts(100, 100)]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(stayingRows([1, 2, 3, 0])).toEqual([true, true, true, false]);
    expect(stayingRows([-1, 0, 1])).toEqual([false, true, true]);
  });

  it("keeps the selection of a row that is filtered out", () => {
    const rows = hosts(5);
    const { list, grid, rowEl } = mount({}, rows);
    list.select("10.0.0.2", "silent");
    list.setRows(rows.filter((h) => h.ip !== "10.0.0.2"));
    expect(list.selected).toBe("10.0.0.2");
    expect(grid.hasAttribute("aria-activedescendant")).toBe(false);
    list.setRows(rows);
    expect(rowEl("10.0.0.2").getAttribute("aria-selected")).toBe("true");
  });
});

describe("scroll position", () => {
  it("anchors the top row while scrolled, and not at the top", () => {
    const rows = hosts(300);
    const { list, view } = mount({}, rows);
    viewHeight(view, 190);
    view.scrollTop = 100 * ROW_H + 5;
    list.setRows([...hosts(5, 1000), ...rows]);
    expect(view.scrollTop).toBe(105 * ROW_H + 5);

    // At the top, arrivals show.
    view.scrollTop = 0;
    list.setRows([...hosts(3, 2000), ...hosts(5, 1000), ...rows]);
    expect(view.scrollTop).toBe(0);

    // "top": back up, then to the selection.
    list.select("10.0.0.150", "silent");
    view.scrollTop = 40 * ROW_H;
    list.setRows([...rows].reverse(), { scroll: "top" });
    expect(view.scrollTop).toBe(149 * ROW_H + ROW_H - 190);
  });

  it("scrolls the selected row back into view when chosen again", () => {
    const { list, view, grid, log } = mount({}, hosts(300));
    list.select("10.0.0.150", "silent");
    view.scrollTop = 0;
    list.select("10.0.0.150");
    expect(view.scrollTop).toBe(150 * ROW_H + ROW_H - 190);
    // Type-select reaches it the same way, and reports nothing new.
    list.select("10.0.0.0", "silent");
    view.scrollTop = 100 * ROW_H;
    key(grid, "1");
    expect(list.selected).toBe("10.0.0.0");
    expect(view.scrollTop).toBe(0);
    expect(log.selected).toEqual([]);
  });

  it("reports what resize-to-fit needs", () => {
    const { list, view, q } = mount({ emptyText: "No hosts yet." },
                                    hosts(7));
    viewHeight(view, 100);
    expect(list.contentHeight).toBe(7 * ROW_H);
    expect(list.viewportHeight).toBe(100);
    list.setRows([]);
    Object.defineProperty(q(".osm-lv-empty"), "offsetHeight", { value: 61 });
    expect(list.contentHeight).toBe(61);
  });
});

describe("empty and loading", () => {
  it("shows the placeholder that fits, as a status", () => {
    const { list, q } = mount({ emptyText: "No hosts yet. Start a scan.",
                                loadingText: "Scanning..." }, []);
    const empty = q(".osm-lv-empty");
    expect(empty.getAttribute("role")).toBe("status");
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toBe("No hosts yet. Start a scan.");
    list.setLoading("loading");
    expect(empty.textContent).toBe("Scanning...");
    list.setRows(hosts(1));
    expect(empty.hidden).toBe(true);
  });

  it("does not re-measure a placeholder whose text did not change", async () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext");
    const { list } = mount({ emptyText: "No hosts yet." }, []);
    await Promise.resolve();
    getContext.mockClear();
    list.setRows([]);
    expect(getContext).not.toHaveBeenCalled();
    list.setLoading("loading");
    list.setLoadingText("Scanning...");
    list.setRows([]);
    getContext.mockClear();
    list.setRows([]);
    expect(getContext).not.toHaveBeenCalled();
  });

  it("changes the placeholder texts in place", () => {
    const { list, q } = mount({ emptyText: "No hosts yet." }, []);
    const empty = q(".osm-lv-empty");
    list.setEmptyText("No hosts on this network.");
    expect(q(".osm-lv-empty")).toBe(empty);
    expect(empty.textContent).toBe("No hosts on this network.");
    expect(empty.hidden).toBe(false);
    // The loading text waits for loading, and the empty text for rows
    // to go.
    list.setLoadingText("Scanning 10.0.0.0/24...");
    expect(empty.textContent).toBe("No hosts on this network.");
    list.setLoading("loading");
    expect(empty.textContent).toBe("Scanning 10.0.0.0/24...");
    list.setLoadingText("Scanning 10.0.1.0/24...");
    expect(empty.textContent).toBe("Scanning 10.0.1.0/24...");
    list.setLoadingText("");
    expect(empty.hidden).toBe(true);
    list.setLoading("loaded");
    list.setRows(hosts(1));
    list.setEmptyText("Nothing here.");
    expect(empty.hidden).toBe(true);
    list.setRows([]);
    expect(empty.textContent).toBe("Nothing here.");
    expect(empty.hidden).toBe(false);
    list.destroy();
    expect(() => list.setEmptyText("x")).toThrow(/destroyed/);
    expect(() => list.setLoadingText("x")).toThrow(/destroyed/);
  });
});

describe("destroy", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("destroys the scroll bars, leaving nothing observing or listening", () => {
    // Every ResizeObserver the list makes, and whether it was let go.
    const made: { targets: Node[]; disconnected: boolean }[] = [];
    vi.stubGlobal("ResizeObserver", class {
      private readonly rec = { targets: [] as Node[], disconnected: false };
      constructor() { made.push(this.rec); }
      observe(target: Node) { this.rec.targets.push(target); }
      unobserve() {}
      disconnect() { this.rec.disconnected = true; }
    });
    const add = vi.spyOn(HTMLElement.prototype, "addEventListener");
    const { list, host, view, q } = mount({ emptyText: "No hosts." }, []);
    const empty = q(".osm-lv-empty");
    // Two scroll bars, the columns' layout and the centered placeholder.
    expect(made).toHaveLength(4);
    expect(made.flatMap((o) => o.targets)).toContain(empty);
    const scroll = vi.spyOn(view, "removeEventListener");
    list.destroy();
    expect(made.every((o) => o.disconnected)).toBe(true);
    expect(scroll.mock.calls.filter((c) => c[0] === "scroll")).toHaveLength(2);
    expect(host.children.length).toBe(0);
    // The host outlives the list: its listeners go too.
    const onHost = add.mock.calls
      .filter((_, i) => add.mock.contexts[i] === host);
    expect(onHost.map((c) => c[0]).sort())
      .toEqual(["contextmenu", "pointerdown"]);
    for (const [, , o] of onHost) {
      expect((o as AddEventListenerOptions | undefined)?.signal?.aborted)
        .toBe(true);
    }
  });
});

describe("pointer", () => {
  it("tracks a mouse press and reports once on release", () => {
    const { list, log, view } = mount();
    pointer(view, "pointerdown", 2 * ROW_H + 4);
    expect(list.selected).toBe("10.0.0.2");
    pointer(view, "pointermove", 5 * ROW_H + 4);
    expect(list.selected).toBe("10.0.0.5");
    expect(log.selected).toEqual([]);
    pointer(view, "pointerup", 5 * ROW_H + 4);
    expect(log.selected).toEqual(["10.0.0.5"]);
  });

  it("selects on a touch tap", async () => {
    const { log, view } = mount();
    await settle();
    pointer(view, "pointerdown", 3 * ROW_H + 4, { pointerType: "touch" });
    pointer(view, "pointerup", 3 * ROW_H + 4, { pointerType: "touch" });
    expect(log.selected).toEqual(["10.0.0.3"]);
  });

  it("opens the selected row on a double-click", () => {
    const { list, log, view } = mount();
    list.select("10.0.0.4", "silent");
    view.dispatchEvent(new MouseEvent("dblclick", {
      bubbles: true, clientY: 4 * ROW_H + 2 }));
    view.dispatchEvent(new MouseEvent("dblclick", {
      bubbles: true, clientY: 6 * ROW_H + 2 }));
    expect(log.opened).toEqual(["10.0.0.4"]);
  });
});

describe("controls in cells", () => {
  it("leave a press on a native button to the button", () => {
    const { list, log, rowEl, view } = mount();
    list.select("10.0.0.1", "silent");
    const star = rowEl("10.0.0.5").querySelector("button")!;
    const capture = vi.spyOn(view, "setPointerCapture");
    pointer(star, "pointerdown", 5 * ROW_H + 4);
    pointer(star, "pointerup", 5 * ROW_H + 4);
    star.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    star.dispatchEvent(new MouseEvent("dblclick", { bubbles: true,
                                                    clientY: 5 * ROW_H }));
    expect(log.starred).toEqual(["10.0.0.5"]);
    expect(list.selected).toBe("10.0.0.1");
    expect(log.selected).toEqual([]);
    expect(log.opened).toEqual([]);
    expect(capture).not.toHaveBeenCalled();
  });

  it("see presses trackPress keeps from bubbling", async () => {
    // A trackPress control stops pointerdown at itself; the list still
    // holds updates for the press, in the capture phase.
    const acted: string[] = [];
    const rows = hosts(3);
    const { list, log, host } = mount({ cell(h, col) {
      if (col.id !== "fav") return h.ip;
      const b = document.createElement("div");
      b.dataset["osmControl"] = "";
      b.textContent = "o";
      trackPress(b, () => acted.push(h.ip));
      return b;
    } }, rows);
    const ctl = host.querySelectorAll<HTMLElement>("[data-osm-control]")[1]!;
    const before = ctl.parentElement;
    pointer(ctl, "pointerdown", ROW_H + 4);
    list.setRows([...rows].reverse());
    // Nothing moved or re-rendered under the press.
    expect(ctl.parentElement).toBe(before);
    expect(order(Array.from(host.querySelectorAll<HTMLElement>(".osm-lv-row"))))
      .toEqual(rows.map((h) => h.ip));
    expect(log.selected).toEqual([]);
    ctl.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(acted).toEqual(["10.0.0.1"]);
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
    await new Promise((r) => setTimeout(r, 0));
    expect(order(Array.from(host.querySelectorAll<HTMLElement>(".osm-lv-row"))))
      .toEqual([...rows].reverse().map((h) => h.ip));
  });

  it("defer updates to a pressed row until its click is over", async () => {
    const rows = hosts(3);
    const { list, log, rowEl } = mount({}, rows);
    const star = rowEl("10.0.0.1").querySelector("button")!;
    pointer(star, "pointerdown", ROW_H + 4);
    log.cellCalls.length = 0;
    list.setRows([rows[0]!, { ...rows[1]!, name: "changed" }, rows[2]!]);
    expect(log.cellCalls).toEqual([]);
    expect(list.rows[1]!.name).toBe("changed");
    pointer(star, "pointerup", ROW_H + 4);
    list.refresh(); // as a click handler would
    expect(log.cellCalls).toEqual([]);
    await new Promise((r) => setTimeout(r, 0));
    expect(log.cellCalls.length).toBe(3 * COLUMNS.length);
    expect(rowEl("10.0.0.1").querySelector("button")).toBe(star);
    expect(rowEl("10.0.0.1").textContent).toContain("changed");
  });

  it("take Space on the selected row from the keyboard", () => {
    const { list, log, grid } = mount();
    list.select("10.0.0.7", "silent");
    const e = key(grid, " ");
    expect(e.defaultPrevented).toBe(true);
    expect(log.starred).toEqual(["10.0.0.7"]);
  });
});

describe("keyboard", () => {
  it("moves the selection and opens with Return", () => {
    const { list, log, grid, view } = mount();
    viewHeight(view, 5 * ROW_H);
    key(grid, "ArrowDown");
    key(grid, "ArrowDown");
    key(grid, "ArrowUp");
    key(grid, "End");
    key(grid, "PageUp");
    key(grid, "Home");
    key(grid, "PageDown");
    expect(log.selected).toEqual(["10.0.0.0", "10.0.0.1", "10.0.0.0",
      "10.0.0.19", "10.0.0.15", "10.0.0.0", "10.0.0.4"]);
    key(grid, "Enter");
    expect(log.opened).toEqual(["10.0.0.4"]);
    key(grid, "ArrowDown", { metaKey: true });
    expect(list.selected).toBe("10.0.0.4");
  });

  it("starts arrows from a focused cell button and takes focus back", () => {
    const { list, grid, rowEl } = mount();
    list.select("10.0.0.2", "silent");
    const star = rowEl("10.0.0.2").querySelector("button")!;
    star.focus();
    key(star, "ArrowDown");
    expect(list.selected).toBe("10.0.0.3");
    expect(document.activeElement).toBe(grid);
  });

  it("gives focus back to the grid when a focused row control leaves", () => {
    const rows = hosts(3);
    const { list, grid, rowEl } = mount({}, rows);
    const star = rowEl("10.0.0.0").querySelector("button")!;
    star.focus();
    expect(document.activeElement).toBe(star);
    list.setRows(rows.slice(1));
    expect(document.activeElement).toBe(grid);

    // A control in a kept row keeps its own focus.
    const kept = rowEl("10.0.0.1").querySelector("button")!;
    kept.focus();
    list.setRows(rows.slice(1));
    expect(document.activeElement).toBe(kept);
  });

  it("type-selects names with spaces", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(10_000);
    const names = ["Apple Extras", "Apple Menu Items", "Applications",
                   "System Folder"];
    const { list, grid } = mount({ typeSelect: (h) => h.name },
      names.map((name, i) => ({ ip: `10.0.1.${i}`, name, ports: 0 })));
    for (const ch of "apple m") key(grid, ch);
    expect(list.selected).toBe("10.0.1.1");
    now.mockReturnValue(12_000); // a pause starts over
    for (const ch of "apple e") key(grid, ch);
    expect(list.selected).toBe("10.0.1.0");
    now.mockReturnValue(14_000);
    for (const ch of "sy") key(grid, ch);
    expect(list.selected).toBe("10.0.1.3");
  });
});

describe("context menu", () => {
  it("selects the row, then asks for the menu", () => {
    const calls: string[] = [];
    const { rowEl } = mount({
      onSelect: (k) => calls.push(`select ${k}`),
      onContextMenu: (k, e) => calls.push(`menu ${k} ${e.clientX}`),
    });
    const e = new MouseEvent("contextmenu", { bubbles: true,
      cancelable: true, clientX: 42 });
    rowEl("10.0.0.6").querySelector(".osm-lv-cell")!.dispatchEvent(e);
    expect(calls).toEqual(["select 10.0.0.6", "menu 10.0.0.6 42"]);
    expect(e.defaultPrevented).toBe(true);
  });

  it("leaves the browser's menu alone without a handler", () => {
    const { rowEl } = mount();
    const e = new MouseEvent("contextmenu", { bubbles: true,
                                              cancelable: true });
    rowEl("10.0.0.6").dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });
});

describe("sorting", () => {
  it("picks a column on a header click and keeps the order", () => {
    const { list, log, q, host, rowEls } = mount({ sort: { column: "ip",
                                                   order: "reversed" } });
    q('[data-column="ports"] button').dispatchEvent(
      new MouseEvent("click", { detail: 0 }));
    expect(log.sorts).toEqual([{ column: "ports", order: "reversed" }]);
    expect(list.sort).toEqual({ column: "ports", order: "reversed" });
    // Ports' normal order is descending, so reversed reads ascending.
    expect(q('[data-column="ports"]').getAttribute("aria-sort"))
      .toBe("ascending");
    expect(q('[data-column="ip"]').hasAttribute("aria-sort")).toBe(false);
    expect(q('[data-column="ports"] button').classList
      .contains("osm-sorted")).toBe(true);
    const sorted = Array.from(host.querySelectorAll(".osm-lv-sorted"));
    expect(sorted.length).toBe(20);
    // The list shades the Ports cells; the order stays the app's (it
    // sorts in onSort and passes the rows to setRows).
    expect(order(rowEls())).toEqual(hosts(20).map((h) => h.ip));
    expect(sorted.every((c) => c.textContent === String(
      Number(c.parentElement!.querySelector(".osm-lv-label")!.textContent!
        .split(".")[3])))).toBe(true);
    // The sorted column again: nothing (the pyramid reverses).
    q('[data-column="ports"] button').dispatchEvent(
      new MouseEvent("click", { detail: 0 }));
    expect(log.sorts.length).toBe(1);
  });

  it("reverses with the sort order button", () => {
    const { list, log, q } = mount({ sort: { column: "name",
                                             order: "normal" } });
    const b = q<HTMLButtonElement>(".osm-lv-sortdir");
    expect(b.getAttribute("aria-pressed")).toBe("false");
    b.dispatchEvent(new MouseEvent("click", { detail: 0 }));
    expect(log.sorts).toEqual([{ column: "name", order: "reversed" }]);
    expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(q('[data-column="name"]').getAttribute("aria-sort"))
      .toBe("descending");
    list.setSort(null);
    expect(b.disabled).toBe(true);
    expect(() => list.setSort({ column: "fav", order: "normal" }))
      .toThrow(/doesn't sort/);
  });

  it("maps orders to directions", () => {
    expect(sortDirection({ column: "ports", order: "normal" }, COLUMNS))
      .toBe("descending");
    expect(sortDirection({ column: "ip", order: "reversed" }, COLUMNS))
      .toBe("descending");
  });

  it("can go without the button", () => {
    const { host } = mount({ sortOrderButton: "none" });
    expect(host.querySelector(".osm-lv-sortdir")).toBeNull();
  });
});

describe("column widths", () => {
  it("splits spare width in whole pixels", () => {
    expect(growWidths([100, 50, 50], [25, 32, 43], 300))
      .toEqual([125, 82, 93]);
    expect(growWidths([100, 50], [1, 0], 120)).toEqual([100, 50]);
    const w = growWidths([10, 10, 10], [1, 1, 0], 37);
    expect(w.reduce((a, b) => a + b)).toBe(37);
    expect(w).toEqual([13, 14, 10]);
  });

  it("resizes a column by its divider", () => {
    const widths: number[] = [];
    const resized: [string, number][] = [];
    const { host, list, q } = mount({
      resize: "drag",
      onColumnResize: (id, w) => resized.push([id, w]),
      cell: (h, col, w) => {
        if (col.id === "name") widths.push(w);
        return col.id === "ip" ? h.ip : "x";
      },
    }, hosts(2));
    const divider = q('[data-column="name"] .osm-lv-divider');
    pointer(divider, "pointerdown", 0, { clientX: 100 });
    pointer(divider, "pointermove", 0, { clientX: 130 });
    expect(list.columnWidths["name"]).toBe(130);
    expect(widths.slice(-2)).toEqual([130, 130]);
    pointer(divider, "pointermove", 0, { clientX: -500 });
    expect(list.columnWidths["name"]).toBe(24);
    pointer(divider, "pointerup", 0, { clientX: -500 });
    expect(resized).toEqual([["name", 24]]);
  });

  it("has no dividers when fixed", () => {
    const { host } = mount();
    expect(host.querySelector(".osm-lv-divider")).toBeNull();
  });
});

describe("window rendering", () => {
  const rendered = (host: HTMLElement) =>
    order(Array.from(host.querySelectorAll<HTMLElement>(".osm-lv-row")));

  it("renders the rows near the view and says where they are", () => {
    const { host, grid, q } = mount({ rendering: "window" }, hosts(300));
    // Ten rows show from the top, eight more below them.
    expect(rendered(host)).toEqual(hosts(18).map((h) => h.ip));
    expect(grid.getAttribute("aria-rowcount")).toBe("301");
    expect(q(".osm-lv-heads").getAttribute("aria-rowindex")).toBe("1");
    const row5 = q(".osm-lv-row:nth-child(6)");
    expect(row5.getAttribute("aria-rowindex")).toBe("7");
    expect(row5.style.top).toBe(`${5 * ROW_H}px`);
    expect(q(".osm-lv-rows").style.height).toBe(`${300 * ROW_H}px`);
  });

  it("follows scrolling, releasing what leaves, keeping the selection", () => {
    const { host, list, log, view, grid } = mount({ rendering: "window" },
                                                  hosts(300));
    list.select("10.0.0.3", "silent");
    view.scrollTop = 100 * ROW_H;
    view.dispatchEvent(new Event("scroll"));
    expect(rendered(host)).toEqual(["10.0.0.3",
      ...hosts(26, 92).map((h) => h.ip)]);
    expect(log.released.length).toBe(17); // rows 0 to 17 but the selected
    const sel = host.querySelector(".osm-selected")!;
    expect(grid.getAttribute("aria-activedescendant")).toBe(sel.id);
    // Keys reach rows without elements.
    key(grid, "End");
    expect(list.selected).toBe("10.0.0.299");
    expect(grid.getAttribute("aria-activedescendant"))
      .toBe(host.querySelector(".osm-selected")!.id);
  });

  it("type-selects rows that have no elements", () => {
    const { list, grid } = mount({ rendering: "window" }, hosts(300));
    for (const ch of "10.0.0.250") key(grid, ch);
    expect(list.selected).toBe("10.0.0.250");
  });

  it("switches on above 1000 rows by default", () => {
    const { list, q } = mount({}, hosts(1000));
    expect(q(".osm-lv-rows").classList.contains("osm-lv-windowed"))
      .toBe(false);
    list.setRows(hosts(1001));
    expect(q(".osm-lv-rows").classList.contains("osm-lv-windowed"))
      .toBe(true);
    expect(q(".osm-lv-rows").children.length).toBeLessThan(40);
    list.setRows(hosts(20));
    expect(q(".osm-lv-rows").classList.contains("osm-lv-windowed"))
      .toBe(false);
    expect(q(".osm-lv-rows").children.length).toBe(20);
    expect(Array.from(q(".osm-lv-rows").children)
      .some((r) => r.hasAttribute("aria-rowindex"))).toBe(false);
  });
});

describe("wheel over the header strip", () => {
  it("scrolls the rows beneath it instead of doing nothing", () => {
    const { view, q } = mount({}, hosts(100));
    Object.defineProperty(view, "scrollHeight", { value: 100 * ROW_H,
                                                  configurable: true });
    Object.defineProperty(view, "clientHeight", { value: 100,
                                                  configurable: true });
    Object.defineProperty(view, "scrollWidth", { value: 400,
                                                 configurable: true });
    Object.defineProperty(view, "clientWidth", { value: 300,
                                                 configurable: true });
    const heads = q(".osm-lv-heads");
    const e = new WheelEvent("wheel", { bubbles: true, cancelable: true,
      deltaY: 38, deltaMode: 0 });
    heads.dispatchEvent(e);
    expect(view.scrollTop).toBe(38);
    expect(e.defaultPrevented).toBe(true);
    // A sideways trackpad gesture scrolls the columns.
    heads.dispatchEvent(new WheelEvent("wheel", { bubbles: true,
      cancelable: true, deltaX: 25 }));
    expect(view.scrollLeft).toBe(25);
    // With no overflow the page keeps the wheel.
    const e2 = new WheelEvent("wheel", { bubbles: true, cancelable: true,
      deltaY: 38 });
    view.scrollTop = 0;
    Object.defineProperty(view, "scrollHeight", { value: 100,
                                                  configurable: true });
    heads.dispatchEvent(e2);
    expect(view.scrollTop).toBe(0);
    expect(e2.defaultPrevented).toBe(false);
  });
});

describe("multiple selection", () => {
  const keys = (n: number) => hosts(n).map((h) => h.ip);

  it("is off by default and rejects an unknown mode", () => {
    const single = mount();
    expect(single.grid.hasAttribute("aria-multiselectable")).toBe(false);
    expect(single.list.selectedKeys).toEqual([]);
    expect(() => single.list.selectKeys(["10.0.0.1", "10.0.0.2"]))
      .toThrow(/single-selection/);
    const host = document.createElement("div");
    expect(() => mountListView(host, {
      label: "x", columns: COLUMNS, key: (h: Host) => h.ip,
      cell: () => "", selection: "many" as never,
    })).toThrow(/selection/);
  });

  it("selects a range with Shift-click and reports once on release", () => {
    const changes: string[][] = [];
    const { list, log, view, grid, rowEl } = mount({
      selection: "multiple",
      onSelectionChange: (k) => changes.push([...k]),
    });
    expect(grid.getAttribute("aria-multiselectable")).toBe("true");
    // Plain click row 1.
    pointer(view, "pointerdown", 1 * ROW_H + 4);
    pointer(view, "pointerup", 1 * ROW_H + 4);
    expect(list.selected).toBe("10.0.0.1");
    expect(list.selectedKeys).toEqual(["10.0.0.1"]);
    expect(log.selected).toEqual(["10.0.0.1"]);
    expect(changes).toEqual([["10.0.0.1"]]);
    log.selected.length = 0;
    changes.length = 0;
    // Shift-click row 4: rows 1..4, anchor stays row 1.
    pointer(view, "pointerdown", 4 * ROW_H + 4, { shiftKey: true });
    pointer(view, "pointerup", 4 * ROW_H + 4, { shiftKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.2", "10.0.0.3",
                                     "10.0.0.4"]);
    expect(list.selected).toBe("10.0.0.4");
    expect(log.selected).toEqual(["10.0.0.4"]);
    expect(changes).toEqual([["10.0.0.1", "10.0.0.2", "10.0.0.3",
                              "10.0.0.4"]]);
    expect(rowEl("10.0.0.2").getAttribute("aria-selected")).toBe("true");
    expect(rowEl("10.0.0.5").getAttribute("aria-selected")).toBe("false");
    // Shift-click row 2 extends the same anchor's range back up.
    pointer(view, "pointerdown", 2 * ROW_H + 4, { shiftKey: true });
    pointer(view, "pointerup", 2 * ROW_H + 4, { shiftKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.2"]);
    expect(rowEl("10.0.0.4").classList.contains("osm-selected")).toBe(false);
  });

  it("drags a range from a row, and collapses a group on a plain click", () => {
    const changes: string[][] = [];
    const { list, log, view } = mount({
      selection: "multiple",
      onSelectionChange: (k) => changes.push([...k]),
    });
    pointer(view, "pointerdown", 2 * ROW_H + 4);
    pointer(view, "pointermove", 5 * ROW_H + 4);
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.3", "10.0.0.4",
                                     "10.0.0.5"]);
    expect(log.selected).toEqual([]);
    pointer(view, "pointerup", 5 * ROW_H + 4);
    expect(log.selected).toEqual(["10.0.0.5"]);
    expect(changes).toEqual([["10.0.0.2", "10.0.0.3", "10.0.0.4",
                              "10.0.0.5"]]);
    // A plain press on one of them selects just it.
    pointer(view, "pointerdown", 3 * ROW_H + 4);
    pointer(view, "pointerup", 3 * ROW_H + 4);
    expect(list.selectedKeys).toEqual(["10.0.0.3"]);
    expect(list.selected).toBe("10.0.0.3");
  });

  it("toggles rows with Command on Mac and Control elsewhere", () => {
    const platform = vi.spyOn(navigator, "platform", "get");
    platform.mockReturnValue("MacIntel");
    const changes: string[][] = [];
    const { list, view } = mount({
      selection: "multiple",
      onSelectionChange: (k) => changes.push([...k]),
    });
    pointer(view, "pointerdown", 1 * ROW_H + 4, { metaKey: true });
    pointer(view, "pointerup", 1 * ROW_H + 4, { metaKey: true });
    pointer(view, "pointerdown", 3 * ROW_H + 4, { metaKey: true });
    pointer(view, "pointerup", 3 * ROW_H + 4, { metaKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.3"]);
    expect(list.selected).toBe("10.0.0.3");
    // Control-click is the contextual menu's on a Mac: no toggle here.
    pointer(view, "pointerdown", 5 * ROW_H + 4, { ctrlKey: true });
    pointer(view, "pointerup", 5 * ROW_H + 4, { ctrlKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.3"]);
    // Command-click the lead removes it; the nearest selection leads.
    pointer(view, "pointerdown", 3 * ROW_H + 4, { metaKey: true });
    pointer(view, "pointerup", 3 * ROW_H + 4, { metaKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1"]);
    expect(list.selected).toBe("10.0.0.1");
    changes.length = 0;
    // On Windows and Linux, Control toggles.
    platform.mockReturnValue("Win32");
    pointer(view, "pointerdown", 3 * ROW_H + 4, { ctrlKey: true });
    pointer(view, "pointerup", 3 * ROW_H + 4, { ctrlKey: true });
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.3"]);
    expect(changes.at(-1)).toEqual(["10.0.0.1", "10.0.0.3"]);
    platform.mockRestore();
  });

  it("extends the range with Shift and the arrow and Page keys", () => {
    const { list, grid, view } = mount({ selection: "multiple" });
    viewHeight(view, 10 * ROW_H);
    key(grid, "ArrowDown"); // row 0
    key(grid, "ArrowDown"); // row 1
    key(grid, "ArrowDown", { shiftKey: true }); // rows 1..2
    key(grid, "ArrowDown", { shiftKey: true }); // rows 1..3
    expect(list.selectedKeys).toEqual(["10.0.0.1", "10.0.0.2", "10.0.0.3"]);
    expect(list.selected).toBe("10.0.0.3");
    key(grid, "ArrowDown"); // plain move collapses to row 4
    expect(list.selectedKeys).toEqual(["10.0.0.4"]);
    key(grid, "End", { shiftKey: true });
    expect(list.selectedKeys).toEqual(keys(20).slice(4));
    expect(list.selected).toBe("10.0.0.19");
    key(grid, "Home", { shiftKey: true });
    expect(list.selectedKeys).toEqual(keys(5));
    expect(list.selected).toBe("10.0.0.0");
    // The anchor stays at row 4, so Page Down extends from there.
    key(grid, "PageDown", { shiftKey: true });
    expect(list.selectedKeys).toEqual(keys(10).slice(4));
    expect(list.selected).toBe("10.0.0.9");
  });

  it("keeps the last distinct key as lead without Array.prototype.at", () => {
    const { list } = mount({ selection: "multiple" });
    // Isolate the selection operation from list setup in older WebKit.
    const at = Object.getOwnPropertyDescriptor(Array.prototype, "at")!;
    try {
      Reflect.deleteProperty(Array.prototype, "at");
      list.selectKeys(["10.0.0.5", "10.0.0.2", "10.0.0.5"]);
    } finally {
      Object.defineProperty(Array.prototype, "at", at);
    }
    expect(list.selected).toBe("10.0.0.2");
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.5"]);
  });

  it("selects, keeps and reports sets programmatically and across filtering", () => {
    const changes: string[][] = [];
    const { list, grid, rowEl } = mount({
      selection: "multiple",
      onSelectionChange: (k) => changes.push([...k]),
    });
    // Display order, whatever order they were given; the last given is lead.
    list.selectKeys(["10.0.0.5", "10.0.0.2"]);
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.5"]);
    expect(list.selected).toBe("10.0.0.2");
    expect(rowEl("10.0.0.2").getAttribute("aria-selected")).toBe("true");
    expect(changes).toEqual([["10.0.0.2", "10.0.0.5"]]);
    // Silent reports nothing.
    changes.length = 0;
    list.selectKeys(["10.0.0.4"], "silent");
    expect(list.selectedKeys).toEqual(["10.0.0.4"]);
    expect(changes).toEqual([]);
    // Filtering out two selected rows keeps their keys selected.
    list.selectKeys(["10.0.0.1", "10.0.0.2"]);
    const rows = hosts(20).filter((h) => h.ip !== "10.0.0.1");
    list.setRows(rows);
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.1"]);
    expect(list.selected).toBe("10.0.0.2");
    // Select the hidden key as lead too.
    list.selectKeys(["10.0.0.2", "10.0.0.1"]);
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.1"]);
    expect(list.selected).toBe("10.0.0.1");
    expect(grid.hasAttribute("aria-activedescendant")).toBe(false);
    list.setRows(hosts(20));
    expect(rowEl("10.0.0.1").getAttribute("aria-selected")).toBe("true");
    expect(grid.getAttribute("aria-activedescendant"))
      .toBe(rowEl("10.0.0.1").id);
    // select() replaces the whole selection.
    list.select("10.0.0.9", "silent");
    expect(list.selectedKeys).toEqual(["10.0.0.9"]);
    list.select(null, "silent");
    expect(list.selectedKeys).toEqual([]);
    expect(list.selected).toBeNull();
  });

  it("keeps a group when its contextual menu opens, and single-selects another", () => {
    const opened: string[] = [];
    let changes = 0;
    const { list, rowEl } = mount({
      selection: "multiple",
      onContextMenu: (k) => opened.push(k),
      onSelectionChange: () => { changes++; },
    });
    list.selectKeys(["10.0.0.2", "10.0.0.4"]);
    changes = 0;
    rowEl("10.0.0.2").querySelector(".osm-lv-cell")!.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(opened).toEqual(["10.0.0.2"]);
    expect(list.selectedKeys).toEqual(["10.0.0.2", "10.0.0.4"]);
    expect(changes).toBe(0);
    rowEl("10.0.0.6").querySelector(".osm-lv-cell")!.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(opened).toEqual(["10.0.0.2", "10.0.0.6"]);
    expect(list.selectedKeys).toEqual(["10.0.0.6"]);
    expect(changes).toBe(1);
  });

  it("keeps off-screen selected rows keyed and painted when they appear", () => {
    const { list, host, view } = mount({
      selection: "multiple", rendering: "window",
    }, hosts(300));
    viewHeight(view, 190);
    list.selectKeys(["10.0.0.250", "10.0.0.3"]);
    expect(list.selectedKeys).toEqual(["10.0.0.3", "10.0.0.250"]);
    expect(list.selected).toBe("10.0.0.3");
    const rendered = () => Array.from(
      host.querySelectorAll<HTMLElement>(".osm-lv-row"));
    // The lead row 3 gets elements; row 250 is off-screen and has none yet.
    expect(rendered().some((r) => r.textContent!.includes("10.0.0.3")))
      .toBe(true);
    expect(rendered().some((r) => r.textContent!.includes("10.0.0.250")))
      .toBe(false);
    view.scrollTop = 240 * ROW_H;
    view.dispatchEvent(new Event("scroll"));
    const r250 = rendered().find((r) =>
      r.querySelector(".osm-lv-label")!.textContent === "10.0.0.250")!;
    expect(r250.getAttribute("aria-selected")).toBe("true");
    expect(r250.classList.contains("osm-selected")).toBe(true);
  });
});

describe("tree rows and disclosure", () => {
  interface Node { id: string; name: string; depth: number }

  function mountTree(rows: Node[], states: Map<string, DisclosureState>,
                     extra: Partial<ListViewOptions<Node>> = {}) {
    const host = document.createElement("div");
    document.body.append(host);
    const opened: Node[] = [];
    const selected: (string | null)[] = [];
    const list = mountListView<Node>(host, {
      label: "Tree",
      columns: [
        { id: "name", title: "Name", width: 160, sort: "ascending" },
        { id: "size", title: "Size", width: 60 },
      ],
      key: (n) => n.id,
      cell: (n) => n.name,
      depth: (n) => n.depth,
      disclosure: (n) => states.get(n.id) ?? "none",
      onDisclosure: (n) => opened.push(n),
      onSelect: (k) => selected.push(k),
      indent: 16,
      ...extra,
    });
    list.setRows(rows);
    const q = <E extends Element = HTMLElement>(sel: string) =>
      host.querySelector<E>(sel)!;
    const names = new Map(rows.map((n) => [n.id, n.name]));
    const row = (id: string) => Array.from(
      host.querySelectorAll<HTMLElement>(".osm-lv-row")).find((r) =>
        r.querySelector(".osm-lv-label")!.textContent ===
          (names.get(id) ?? id))!;
    return { host, list, opened, selected, q, row };
  }

  const nodes: Node[] = [
    { id: "a", name: "Folder A", depth: 0 },
    { id: "a1", name: "Child A1", depth: 1 },
    { id: "b", name: "Folder B", depth: 0 },
    { id: "b1", name: "Child B1", depth: 1 },
  ];

  it("rejects bad tree options and row states", () => {
    const host = document.createElement("div");
    const base = {
      label: "x", columns: COLUMNS, key: (h: Host) => h.ip,
      cell: () => "",
    };
    expect(() => mountListView(host, { ...base,
      disclosure: () => "collapsed" })).toThrow(/onDisclosure/);
    expect(() => mountListView(host, { ...base, indent: -1 }))
      .toThrow(/indent/);
    expect(() => mountListView(host, { ...base, indent: 1.5 }))
      .toThrow(/indent/);
    const { list } = mountTree([{ id: "a", name: "A", depth: 0 }], new Map());
    expect(() => list.setRows([{ id: "a", name: "A", depth: -1 }]))
      .toThrow(/depth/);
    expect(() => list.setRows([{ id: "a", name: "A", depth: 0.5 }]))
      .toThrow(/depth/);
    const bad = mountTree([], new Map([["a", "open" as never]]));
    expect(() => bad.list.setRows([{ id: "a", name: "A", depth: 0 }]))
      .toThrow(/disclosure/);
  });

  it("makes a treegrid with levels, expanded rows and drawn triangles", () => {
    const states = new Map<string, DisclosureState>([
      ["a", "collapsed"], ["b", "expanded"]]);
    const { host, q, row } = mountTree(nodes, states);
    expect(q(".osm-lv-grid").getAttribute("role")).toBe("treegrid");
    expect(host.classList.contains("osm-lv-tree")).toBe(true);
    expect(host.classList.contains("osm-lv-has-disclosure")).toBe(true);
    expect(row("a").getAttribute("aria-level")).toBe("1");
    expect(row("a1").getAttribute("aria-level")).toBe("2");
    expect(row("a").getAttribute("aria-expanded")).toBe("false");
    expect(row("b").getAttribute("aria-expanded")).toBe("true");
    expect(row("a1").hasAttribute("aria-expanded")).toBe(false);
    const ta = row("a").querySelector<HTMLButtonElement>(".osm-lv-disclosure")!;
    const tb = row("b").querySelector<HTMLButtonElement>(".osm-lv-disclosure")!;
    expect(ta.dataset["state"]).toBe("collapsed");
    expect(ta.getAttribute("aria-label")).toBe("Expand");
    expect(tb.dataset["state"]).toBe("expanded");
    expect(tb.getAttribute("aria-label")).toBe("Collapse");
    // Leaves have no button, so Space reaches their own controls.
    expect(row("a1").querySelector(".osm-lv-disclosure")).toBeNull();
    // The primary cell holds the triangle before the label.
    expect(row("a").querySelector(".osm-lv-primary")!.firstElementChild)
      .toBe(ta);
    // A depth class sets its whole-pixel indent in the list's own sheet.
    expect(row("a1").classList.contains("osm-lv-d1")).toBe(true);
    expect(row("a").classList.contains("osm-lv-d1")).toBe(false);
    const at = host.dataset["osmLv"];
    const style = document.querySelector<HTMLStyleElement>(
      `style[data-osmium-list-view="osm-lv-${at}"]`)!;
    const rules = Array.from(style.sheet!.cssRules) as CSSStyleRule[];
    const depthRule = rules.find((r) => r.selectorText.endsWith(".osm-lv-d1"))!;
    expect(depthRule.style.getPropertyValue("--osm-lv-indent"))
      .toBe("16px");
    // A list without tree options stays a plain grid.
    const plain = mount();
    expect(plain.grid.getAttribute("role")).toBe("grid");
    expect(plain.host.classList.contains("osm-lv-tree")).toBe(false);
  });

  it("toggles on a triangle click or Space without selecting the row", () => {
    const states = new Map<string, DisclosureState>([["a", "collapsed"]]);
    const { list, opened, selected, row, q, host } = mountTree(
      nodes.slice(0, 1), states);
    const ta = row("a").querySelector<HTMLButtonElement>(".osm-lv-disclosure")!;
    pointer(ta, "pointerdown", 4);
    pointer(ta, "pointerup", 4);
    ta.click();
    expect(opened.map((n) => n.id)).toEqual(["a"]);
    expect(list.selected).toBeNull();
    expect(selected).toEqual([]);
    // Space on the selected row activates its first control, the triangle.
    list.select("a", "silent");
    key(q(".osm-lv-grid"), " ");
    expect(opened.map((n) => n.id)).toEqual(["a", "a"]);
    expect(list.selected).toBe("a");
    expect(host.querySelector(".osm-lv-row.osm-selected")).toBe(row("a"));
  });

  it("prefers the disclosure for Space even with a control in an earlier column", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const checked: string[] = [];
    const opened: string[] = [];
    const states = new Map<string, DisclosureState>([["a", "collapsed"]]);
    interface RowT { id: string; name: string; depth: number }
    const rows: RowT[] = [
      { id: "a", name: "Folder A", depth: 0 },
      { id: "b", name: "Leaf B", depth: 0 },
    ];
    const list = mountListView<RowT>(host, {
      label: "Tree",
      columns: [
        { id: "check", title: "", width: 24 },
        { id: "name", title: "Name", width: 160, sort: "ascending" },
      ],
      primary: "name",
      key: (r) => r.id,
      cell(r, col, _w, current) {
        if (col.id === "name") return r.name;
        const input = (current as HTMLInputElement | null) ??
          Object.assign(document.createElement("input"), { type: "checkbox" });
        if (!current) input.addEventListener("click", () => checked.push(r.id));
        input.setAttribute("aria-label", `Check ${r.name}`);
        return input;
      },
      depth: (r) => r.depth,
      disclosure: (r) => states.get(r.id) ?? "none",
      onDisclosure: (r) => opened.push(r.id),
    });
    list.setRows(rows);
    const grid = host.querySelector<HTMLElement>(".osm-lv-grid")!;
    // The folder's triangle is after the checkbox column; Space still
    // chooses the triangle, leaving the checkbox alone.
    list.select("a", "silent");
    key(grid, " ");
    expect(opened).toEqual(["a"]);
    expect(checked).toEqual([]);
    // A repeat while held does not toggle again.
    key(grid, " ", { repeat: true });
    expect(opened).toEqual(["a"]);
    expect(checked).toEqual([]);
    // A leaf has no triangle, so Space uses the checkbox in column one.
    list.select("b", "silent");
    key(grid, " ");
    expect(opened).toEqual(["a"]);
    expect(checked).toEqual(["b"]);
    key(grid, " ", { repeat: true });
    expect(checked).toEqual(["b"]);
    // A space while typing is part of the type-select text, not a click.
    list.setRows([...rows, { id: "c", name: "a b", depth: 0 }]);
    const now = vi.spyOn(Date, "now").mockReturnValue(50_000);
    list.select("b", "silent");
    key(grid, "a");
    key(grid, " ");
    expect(list.selected).toBe("c");
    expect(opened).toEqual(["a"]);
    expect(checked).toEqual(["b"]);
    now.mockRestore();
  });

  it("uses Left/Right to collapse, expand and move by depth", () => {
    const states = new Map<string, DisclosureState>([
      ["a", "collapsed"], ["b", "expanded"]]);
    const { list, opened, q } = mountTree(nodes, states);
    list.select("a", "silent");
    let e = key(q(".osm-lv-grid"), "ArrowRight");
    expect(e.defaultPrevented).toBe(true);
    expect(opened.map((n) => n.id)).toEqual(["a"]);
    list.select("b", "silent");
    key(q(".osm-lv-grid"), "ArrowLeft");
    expect(opened.map((n) => n.id)).toEqual(["a", "b"]);
    // Right on an expanded row moves to its first child.
    list.select("b", "silent");
    key(q(".osm-lv-grid"), "ArrowRight");
    expect(list.selected).toBe("b1");
    expect(opened.length).toBe(2);
    // Left on a child selects its parent row.
    key(q(".osm-lv-grid"), "ArrowLeft");
    expect(list.selected).toBe("b");
    // A leaf at the root has nowhere to go and reports nothing.
    list.select("b1", "silent");
    e = key(q(".osm-lv-grid"), "ArrowRight");
    expect(e.defaultPrevented).toBe(false);
    // A closed folder's Right is the toggle; nothing changes yet in states.
    list.select("a", "silent");
    e = key(q(".osm-lv-grid"), "ArrowRight");
    expect(e.defaultPrevented).toBe(true);
    expect(opened.map((n) => n.id)).toEqual(["a", "b", "a"]);
  });

  it("re-renders triangles on refresh and passes current row data", () => {
    const states = new Map<string, DisclosureState>([["a", "collapsed"]]);
    const rows = [{ id: "a", name: "Folder A", depth: 0 }];
    const { list, opened, row, q } = mountTree(rows, states);
    const ta = row("a").querySelector<HTMLButtonElement>(".osm-lv-disclosure")!;
    ta.click();
    expect(opened[0]).toBe(rows[0]);
    // Same key, new row object, state expanded in the app: refresh shows it.
    const next = [{ id: "a", name: "Folder A", depth: 0 }];
    states.set("a", "expanded");
    list.setRows(next);
    const tb = row("a").querySelector<HTMLButtonElement>(".osm-lv-disclosure")!;
    expect(tb.dataset["state"]).toBe("expanded");
    expect(row("a").getAttribute("aria-expanded")).toBe("true");
    tb.click();
    expect(opened[1]).toBe(next[0]);
    // refresh() also picks up a state changed outside the row object.
    states.set("a", "none");
    list.refresh();
    expect(row("a").querySelector(".osm-lv-disclosure")).toBeNull();
    expect(row("a").hasAttribute("aria-expanded")).toBe(false);
    // The grid keeps its role and depth attributes on the updated row.
    expect(q(".osm-lv-grid").getAttribute("role")).toBe("treegrid");
    expect(row("a").getAttribute("aria-level")).toBe("1");
  });

  it("keeps tree classes off a destroyed list", () => {
    const { host, list } = mountTree(nodes, new Map());
    list.destroy();
    expect(host.className).toBe("");
  });
});
