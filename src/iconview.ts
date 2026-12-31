// A Finder-style icon view over any data: a keyed grid of 32px icons
// with labels wrapped to two whole-pixel lines and an optional detail
// line, selection highlighted on the label (the icon darkens), roving
// tabindex, arrow/Home/End/Page keys, type-select, contextual menus
// and a scroll bar. Single selection, one icon per tile.
//
// The tile grid (112px columns, 6px apart, 72px rows, 14px apart,
// 12px and 14px padding, a 32px icon 40px in) follows the kit's own
// earlier icon grid and the Mac OS 8 HIG's icon-view layout; it is not
// measured from a Mac OS 8 capture. Soft parts (label wrapping, the
// detail line, the focus ring, Home/End/Page keys and the keyboard
// menu key) are additions, as the README says.
import {
  attachScrollbar, centerText, part, stopCentering, textWidth,
} from "./controls.js";
import { installOsmium } from "./install.js";
import type { ListLoadState } from "./listview.js";

/** An icon's image (a CSS image such as `var(--osm-sprite-icon-printer)`)
 * and optional short label. */
export interface IconViewIcon {
  readonly image: string;
  readonly label?: string;
}

export type IconViewScroll = "keep" | "top";

export interface SetIconViewRowsOptions {
  /** Default "keep": leave the scroll position alone. "top" goes back
   * to the top and then to the selected row, like a list view. */
  readonly scroll?: IconViewScroll;
}

export interface IconViewOptions<T> {
  /** The listbox's accessible name. */
  readonly label: string;
  /** Stable id, used to keep each tile's element as rows change. */
  key(row: T): string;
  /** The tile's name; wrapped to at most two lines measured in the
   * caption font, with an ellipsis if the rest doesn't fit one line. */
  name(row: T): string;
  /** The 32 x 32 icon shown above the name; null or omitted hides it. */
  icon?(row: T): IconViewIcon | null;
  /** An optional smaller line under the name (a device's address, say). */
  detail?(row: T): string;
  /** App classes for the tile (stale, hidden, new), recomputed with
   * its content. Style weight on the tile or `.osm-iv-name` so the
   * label wrap measures it. */
  rowClass?(row: T): readonly string[];
  /** The tile's accessible name. Default: the name, detail and icon
   * label joined with commas. */
  rowLabel?(row: T): string;
  /** The text type-select matches. Default: `name(row)`. */
  typeSelect?(row: T): string;
  /** Placeholder shown while there are no rows and loading is over. */
  readonly emptyText?: string;
  /** Placeholder shown while there are no rows yet (setLoading). */
  readonly loadingText?: string;
  /** The reader selected `key` (null: the selection was cleared). */
  onSelect?(key: string | null): void;
  /** A double-click on the selected tile, or Return. */
  onOpen?(key: string): void;
  /** A contextual menu request (Control-click, right-click, the Menu
   * key or Shift-F10) on tile `key`, selected first. `event` gives the
   * position; a request on empty space is left to the page. */
  onContextMenu?(key: string, event: MouseEvent): void;
}

export interface OsmiumIconView<T> {
  readonly element: HTMLElement;
  /** The rows as last passed to setRows, in display order. */
  readonly rows: readonly T[];
  /** The selected key, or null. It may name a key no row has
   * (filtered out): nothing shows selected then, and it shows again
   * if the row comes back. */
  readonly selected: string | null;
  /** The height the tiles need and the height they have now. */
  readonly contentHeight: number;
  readonly viewportHeight: number;
  /** Replace the rows. Rows are matched by key; a row whose object is
   * the same (===) as before keeps its tile untouched. Throws on a
   * duplicate key. */
  setRows(rows: readonly T[], opts?: SetIconViewRowsOptions): void;
  /** Render every tile again, after state `name`, `detail`, `icon`,
   * `rowClass` or `rowLabel` reads changed. */
  refresh(): void;
  /** Select `key` (null clears) and scroll it into view. Default
   * "notify" reports it to onSelect. */
  select(key: string | null, mode?: "notify" | "silent"): void;
  /** Scroll `key`'s tile into view without selecting or reporting it. */
  reveal(key: string): void;
  /** Show `state`'s placeholder while there are no rows. */
  setLoading(state: ListLoadState): void;
  /** Replace the empty placeholder text, updating it in place; ""
   * shows none. */
  setEmptyText(text: string): void;
  /** Replace the loading placeholder text, updating it in place; ""
   * shows none. */
  setLoadingText(text: string): void;
  /** Give the view the keyboard: the selected tile, or the grid. */
  focus(): void;
  /** Remove the tiles, scroll bar and listeners, restore the host and
   * stop observing; the host can be mounted again. */
  destroy(): void;
}

/** Tile geometry (see the header). */
const TILE_W = 112;
const TILE_H = 72;
const PAD_X = 12;
const PAD_Y = 14;
const COL_GAP = 6;
const ROW_GAP = 14;
const ROW_PITCH = TILE_H + ROW_GAP;
const LABEL_PAD = 3;
/** Width available to a label line, its 3px padding either side included. */
const LABEL_MAX = TILE_W - 2 * LABEL_PAD;

/** Type-select starts over after this long without a key. */
const TYPE_RESET_MS = 1000;
/** A menu key press opens the menu; the contextmenu event some engines
 * send just after it is the same request and is dropped once. */
const KEY_MENU_MS = 500;
const BREAK_AFTER = /[\s\-._]/;
const NAV_KEYS = new Set([
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "Home", "End", "PageUp", "PageDown",
]);

/** The longest n in 1..max for which `fits(n)` holds, or 1. */
function longest(max: number, fits: (n: number) => boolean): number {
  let lo = 1;
  let hi = Math.max(1, max);
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Break a tile name into at most two lines of at most `maxWidth` px:
 * the first line breaks after the last space, hyphen, period or
 * underscore that fits (anywhere if none does); a second line too
 * long ends in an ellipsis. Pure; `measure` returns whole-pixel text
 * advances. */
export function wrapIconLabel(text: string, maxWidth: number,
                              measure: (s: string) => number): string[] {
  if (text === "") return [];
  if (text.length < 2 || measure(text) <= maxWidth) return [text];

  const fit = longest(text.length, (n) => measure(text.slice(0, n)) <= maxWidth);
  let cut = fit;
  for (let i = fit; i > 0; i--) {
    if (BREAK_AFTER.test(text[i - 1]!)) {
      cut = i;
      break;
    }
  }
  const first = text.slice(0, cut).trimEnd() || text.slice(0, cut);
  const rest = text.slice(cut).trimStart();
  if (!rest) return [first];
  if (measure(rest) <= maxWidth) return [first, rest];
  const kept = longest(rest.length,
    (n) => measure(`${rest.slice(0, n)}…`) <= maxWidth);
  return [first, `${rest.slice(0, kept).trimEnd()}…`];
}

interface Tile<T> {
  readonly key: string;
  data: T;
  readonly el: HTMLElement;
  readonly icon: HTMLElement | null;
  readonly name: HTMLElement;
  readonly detail: HTMLElement | null;
  classes: readonly string[];
  iconImage: string;
  shownName: string | null;
  shownDetail: string | null;
  shownLabel: string | null;
  shownFonts: number;
}

let viewSeq = 0;
let tileSeq = 0;
const mounted = new WeakSet<HTMLElement>();

/** Mount an icon view in `host`, which gets the `.osm-iconview` and
 * `.osm-list` classes and a scroll bar; give it a size. Throws if the
 * host already has an icon view. */
export function mountIconView<T>(host: HTMLElement,
                                 opts: IconViewOptions<T>): OsmiumIconView<T> {
  if (mounted.has(host)) throw new Error("this host already has an icon view");
  mounted.add(host);
  void installOsmium().catch(() => {}); // the icons and fonts are sprites/faces

  const seq = ++viewSeq;
  const id = `osm-iconview-${seq}`;
  host.classList.add("osm-iconview", "osm-list");
  host.dataset["osmIv"] = String(seq);

  // Icon images go on each tile's icon as a CSS background image. This
  // avoids inserting a style sheet (which a strict CSP can refuse); the
  // view still works when a page sets style-src 'self' with no nonce.
  const validImages = new Set<string>();

  const grid = part("div", "osm-iconview-grid osm-list-view");
  grid.id = id;
  grid.setAttribute("role", "listbox");
  grid.setAttribute("aria-label", opts.label);
  grid.tabIndex = 0;
  const empty = part("div", "osm-list-empty osm-iconview-empty");
  empty.setAttribute("role", "status");
  empty.hidden = true;
  host.append(grid, empty);
  const sb = attachScrollbar(host, grid, ROW_PITCH);

  const listening = new AbortController();
  const signal = listening.signal;
  let rowsData: readonly T[] = [];
  const byKey = new Map<string, Tile<T>>();
  const tileByElement = new WeakMap<Element, Tile<T>>();
  let order: Tile<T>[] = [];
  let selectedKey: string | null = null;
  let tabStopKey: string | null = null;
  let loadState: ListLoadState = "loaded";
  let emptyText = opts.emptyText;
  let loadingText = opts.loadingText;
  let fontsReady = 0;
  let destroyed = false;
  let keyMenuAt = -Infinity;

  const alive = () => {
    if (destroyed) throw new Error("this icon view was destroyed");
  };

  function renderName(tile: Tile<T>, text: string): void {
    const measure = (s: string) => textWidth(s, tile.name);
    const lines = wrapIconLabel(text, LABEL_MAX, measure);
    tile.name.replaceChildren();
    for (const lineText of lines) {
      const line = part("span", "osm-iv-line");
      line.textContent = lineText;
      const width = measure(lineText);
      line.style.marginLeft =
        `${Math.max(0, Math.floor((TILE_W - width - 2 * LABEL_PAD) / 2))}px`;
      tile.name.append(line);
    }
    tile.shownName = text;
    tile.shownFonts = fontsReady;
  }

  function renderTile(tile: Tile<T>, force = false): void {
    const data = tile.data;
    const refont = tile.shownFonts !== fontsReady;
    const iconData = opts.icon?.(data) ?? null;
    const detailText = opts.detail?.(data) ?? "";
    const name = opts.name(data) ?? "";
    if (tile.icon) {
      const image = iconData?.image ?? "";
      if (image !== tile.iconImage) {
        if (image && !validImages.has(image)) {
          tile.icon.style.backgroundImage = "";
          tile.icon.style.backgroundImage = image;
          if (!tile.icon.style.backgroundImage)
            throw new Error(`icon image "${image}" is not a CSS image`);
          validImages.add(image);
        }
        tile.icon.style.backgroundImage = image;
        tile.iconImage = image;
      }
      tile.icon.hidden = !iconData;
    }

    const classes = opts.rowClass?.(data) ?? [];
    const sameClasses = classes.length === tile.classes.length &&
      classes.every((c, i) => c === tile.classes[i]);
    if (!sameClasses) {
      for (const c of tile.classes)
        if (!classes.includes(c)) tile.el.classList.remove(c);
      for (const c of classes) tile.el.classList.add(c);
      tile.classes = [...classes];
    }

    if (tile.detail) {
      if (force || refont || tile.shownDetail !== detailText) {
        tile.detail.textContent = detailText;
        tile.detail.hidden = detailText === "";
        tile.shownDetail = detailText;
        if (detailText) {
          const width = textWidth(detailText, tile.detail);
          tile.detail.style.marginLeft =
            `${Math.max(0, Math.floor((TILE_W - width) / 2))}px`;
        }
      }
    }

    if (force || !sameClasses || refont || tile.shownName !== name)
      renderName(tile, name);

    const label = opts.rowLabel
      ? opts.rowLabel(data)
      : [name, detailText, iconData?.label ?? ""]
          .filter(Boolean).join(", ");
    if (tile.shownLabel !== label) {
      tile.el.setAttribute("aria-label", label);
      tile.shownLabel = label;
    }
  }

  function createTile(key: string, data: T): Tile<T> {
    const el = part("div", "osm-iv-tile");
    el.id = `${id}-t${++tileSeq}`;
    el.setAttribute("role", "option");
    el.setAttribute("aria-selected", String(key === selectedKey));
    el.classList.toggle("osm-selected", key === selectedKey);
    el.tabIndex = -1;
    const icon = opts.icon ? part("span", "osm-iv-icon") : null;
    if (icon) {
      icon.setAttribute("aria-hidden", "true");
      icon.hidden = true;
    }
    const name = part("span", "osm-iv-name");
    const detail = opts.detail ? part("span", "osm-iv-detail") : null;
    if (detail) detail.hidden = true;
    el.append(...(icon ? [icon] : []), name, ...(detail ? [detail] : []));
    const tile: Tile<T> = {
      key, data, el, icon, name, detail,
      classes: [], iconImage: "",
      shownName: null, shownDetail: null, shownLabel: null, shownFonts: -1,
    };
    tileByElement.set(el, tile);
    grid.append(el);
    renderTile(tile, true);
    return tile;
  }

  function reorderTiles(next: readonly Tile<T>[]): void {
    let cursor = grid.firstElementChild;
    for (const tile of next) {
      if (tile.el === cursor) cursor = cursor.nextElementSibling;
      else grid.insertBefore(tile.el, cursor);
    }
  }

  function updateTabStop(): void {
    const stop = selectedKey !== null && byKey.has(selectedKey)
      ? selectedKey : (order[0]?.key ?? null);
    if (stop !== tabStopKey) {
      if (tabStopKey !== null) {
        const old = byKey.get(tabStopKey);
        if (old) old.el.tabIndex = -1;
      }
      tabStopKey = stop;
      if (stop !== null) byKey.get(stop)!.el.tabIndex = 0;
    }
    grid.tabIndex = order.length ? -1 : 0;
  }

  function showSelection(oldKey: string | null, key: string | null): void {
    if (oldKey !== null) {
      const old = byKey.get(oldKey);
      if (old) {
        old.el.classList.remove("osm-selected");
        old.el.setAttribute("aria-selected", "false");
      }
    }
    if (key !== null) {
      const next = byKey.get(key);
      if (next) {
        next.el.classList.add("osm-selected");
        next.el.setAttribute("aria-selected", "true");
      }
    }
  }

  function scrollTile(el: HTMLElement): void {
    const top = el.offsetTop - PAD_Y;
    const bottom = el.offsetTop + el.offsetHeight + PAD_Y;
    if (top < grid.scrollTop) grid.scrollTop = Math.max(0, top);
    else if (bottom > grid.scrollTop + grid.clientHeight)
      grid.scrollTop = bottom - grid.clientHeight;
  }

  function revealKey(key: string): void {
    const tile = byKey.get(key);
    if (tile) scrollTile(tile.el);
  }

  function selectedTile(): Tile<T> | undefined {
    return selectedKey === null ? undefined : byKey.get(selectedKey);
  }

  function selectKey(key: string | null, mode: "notify" | "silent"): void {
    if (key === selectedKey) {
      if (key !== null) revealKey(key);
      return;
    }
    const old = selectedKey;
    selectedKey = key;
    showSelection(old, key);
    updateTabStop();
    if (key !== null) revealKey(key);
    if (mode === "notify") opts.onSelect?.(key);
  }

  function tileFromTarget(target: EventTarget | null): Tile<T> | undefined {
    if (!(target instanceof Element)) return undefined;
    const el = target.closest<HTMLElement>(".osm-iv-tile");
    return el && grid.contains(el) ? tileByElement.get(el) : undefined;
  }

  function showEmpty(): void {
    const text = order.length ? ""
      : (loadState === "loading" ? loadingText : emptyText) ?? "";
    const wasHidden = empty.hidden;
    const changed = empty.textContent !== text;
    if (changed) empty.textContent = text;
    empty.hidden = !text;
    if (text && (changed || wasHidden)) centerText(empty);
    if (!text) stopCentering(empty);
  }

  // ---- keyboard and pointer --------------------------------------------

  function columnCount(): number {
    return Math.max(1, Math.floor(
      (grid.clientWidth - 2 * PAD_X + COL_GAP) / (TILE_W + COL_GAP)));
  }

  let typed = "";
  let typedAt = -Infinity;
  const typing = () => typed !== "" && Date.now() - typedAt < TYPE_RESET_MS;

  function typeSelectText(tile: Tile<T>): string {
    return ((opts.typeSelect?.(tile.data) ?? opts.name(tile.data)) || "")
      .toLowerCase();
  }

  function selectAndFocus(key: string): void {
    selectKey(key, "notify");
    const tile = byKey.get(key);
    if (!tile) return;
    tile.el.focus({ preventScroll: true });
    scrollTile(tile.el);
  }

  const below = (at: number, cols: number, last: number): number =>
    at + cols <= last ? at + cols
      : Math.floor(last / cols) > Math.floor(at / cols) ? last : at;

  function openKeyMenu(): void {
    const tile = selectedTile();
    if (!tile || !opts.onContextMenu) return;
    scrollTile(tile.el);
    const line = tile.name.lastElementChild ?? tile.name;
    const r = line.getBoundingClientRect();
    keyMenuAt = performance.now();
    const event = new MouseEvent("contextmenu", {
      bubbles: false, cancelable: true, view: window,
      clientX: Math.round(r.left), clientY: Math.round(r.bottom),
      button: 2, buttons: 2,
    });
    event.preventDefault();
    opts.onContextMenu(tile.key, event);
  }

  grid.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey ||
        e.isComposing) return;
    if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
      if (!selectedTile() || !opts.onContextMenu) return;
      e.preventDefault();
      if (!e.repeat) openKeyMenu();
      return;
    }
    if (NAV_KEYS.has(e.key)) {
      if (!order.length) return;
      e.preventDefault();
      const at = selectedKey === null
        ? -1 : order.findIndex((tile) => tile.key === selectedKey);
      const last = order.length - 1;
      const cols = columnCount();
      const page = cols * Math.max(1, Math.floor(grid.clientHeight / ROW_PITCH) - 1);
      const next =
        e.key === "ArrowRight" ? (at < 0 ? 0 : Math.min(last, at + 1))
        : e.key === "ArrowLeft" ? (at < 0 ? last : Math.max(0, at - 1))
        : e.key === "ArrowDown" ? (at < 0 ? 0 : below(at, cols, last))
        : e.key === "ArrowUp" ? (at < 0 ? last : at < cols ? at : at - cols)
        : e.key === "Home" ? 0
        : e.key === "End" ? last
        : e.key === "PageDown" ? Math.min(last, Math.max(0, at) + page)
        : Math.max(0, (at < 0 ? last : at) - page);
      selectAndFocus(order[next]!.key);
      return;
    }
    if (e.key === "Enter") {
      const tile = selectedTile();
      if (!tile || e.repeat) return;
      e.preventDefault();
      opts.onOpen?.(tile.key);
      return;
    }
    if (e.key.length === 1) {
      e.preventDefault();
      if (e.key === " " && !typing()) return;
      typed = (typing() ? typed : "") + e.key.toLowerCase();
      typedAt = Date.now();
      const match = order.find((tile) => typeSelectText(tile).startsWith(typed));
      if (match) selectAndFocus(match.key);
    }
  }, { signal });

  grid.addEventListener("focusin", (e) => {
    const tile = tileFromTarget(e.target);
    if (tile && tile.key !== selectedKey) selectKey(tile.key, "notify");
  }, { signal });

  grid.addEventListener("pointerdown", (e) => {
    keyMenuAt = -Infinity;
    if (e.button !== 0 || e.ctrlKey) return;
    const tile = tileFromTarget(e.target);
    if (!tile) return;
    if (tile.key !== selectedKey) selectKey(tile.key, "notify");
    tile.el.focus({ preventScroll: true });
  }, { signal });

  grid.addEventListener("dblclick", (e) => {
    const tile = tileFromTarget(e.target);
    if (tile && tile.key === selectedKey) opts.onOpen?.(tile.key);
  }, { signal });

  grid.addEventListener("contextmenu", (e) => {
    if (!opts.onContextMenu || e.defaultPrevented) return;
    if (performance.now() - keyMenuAt < KEY_MENU_MS) {
      keyMenuAt = -Infinity;
      e.preventDefault();
      return;
    }
    const tile = tileFromTarget(e.target);
    if (!tile) return;
    e.preventDefault();
    if (tile.key !== selectedKey) selectKey(tile.key, "notify");
    tile.el.focus({ preventScroll: true });
    opts.onContextMenu(tile.key, e);
  }, { signal });

  // ---- fonts -----------------------------------------------------------

  void installOsmium().catch(() => {}).finally(() => {
    if (destroyed) return;
    fontsReady++;
    for (const tile of order) renderTile(tile, true);
    sb.update();
  });

  return {
    element: host,
    get rows() { return rowsData; },
    get selected() { return selectedKey; },
    get contentHeight() { return grid.scrollHeight; },
    get viewportHeight() { return grid.clientHeight; },
    setRows(rows, opts2 = {}) {
      alive();
      const keys = rows.map((row) => opts.key(row));
      const seen = new Set<string>();
      for (const k of keys) {
        if (seen.has(k)) throw new Error(`duplicate row key "${k}"`);
        seen.add(k);
      }
      const hadFocus = grid.contains(document.activeElement);
      const focused = tileFromTarget(document.activeElement);
      for (const tile of order) {
        if (!seen.has(tile.key)) {
          tile.el.remove();
          byKey.delete(tile.key);
          if (tabStopKey === tile.key) tabStopKey = null;
        }
      }
      const next: Tile<T>[] = [];
      rows.forEach((row, i) => {
        const key = keys[i]!;
        let tile = byKey.get(key);
        if (!tile) {
          tile = createTile(key, row);
          byKey.set(key, tile);
        } else if (tile.data !== row) {
          tile.data = row;
          renderTile(tile);
        }
        next.push(tile);
      });
      rowsData = rows;
      order = next;
      reorderTiles(next);
      updateTabStop();
      showEmpty();
      if (opts2.scroll === "top") {
        grid.scrollTop = 0;
        if (selectedKey !== null) revealKey(selectedKey);
      }
      sb.update();
      // Moving or removing an element drops the keyboard to <body>.
      // Keep it in the grid: on the same tile if it stayed, else on the
      // selected tile if it is still there, else on the grid itself.
      if (hadFocus && !grid.contains(document.activeElement)) {
        const same = focused && byKey.get(focused.key) === focused
          ? focused : undefined;
        const selected = selectedKey === null
          ? undefined : byKey.get(selectedKey);
        const target = same ?? selected;
        if (target && grid.contains(target.el))
          target.el.focus({ preventScroll: true });
        else grid.focus({ preventScroll: true });
      }
    },
    refresh() {
      alive();
      for (const tile of order) renderTile(tile, true);
      sb.update();
    },
    select(key, mode = "notify") {
      alive();
      selectKey(key, mode);
    },
    reveal(key) {
      alive();
      revealKey(key);
    },
    setLoading(state) {
      alive();
      loadState = state;
      showEmpty();
    },
    setEmptyText(text) {
      alive();
      emptyText = text;
      showEmpty();
    },
    setLoadingText(text) {
      alive();
      loadingText = text;
      showEmpty();
    },
    focus() {
      alive();
      const tile = selectedTile();
      if (tile) {
        tile.el.focus({ preventScroll: true });
        scrollTile(tile.el);
      } else grid.focus({ preventScroll: true });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      listening.abort();
      sb.destroy();
      stopCentering(empty);
      order = [];
      byKey.clear();
      rowsData = [];
      host.replaceChildren();
      host.classList.remove("osm-iconview", "osm-list");
      delete host.dataset["osmIv"];
      mounted.delete(host);
    },
  };
}
