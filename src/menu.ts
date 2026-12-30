// An open Mac OS 8 menu's list, shared by the menu bar's pull-down
// menus (menubar.ts) and contextual menus (contextmenu.ts): items drawn
// like the pop-up menus' (.osm-menu.osm-pulldown), with dimmed items,
// check marks, separators, keyboard equivalents and submenus, the
// highlight, the arrow keys' stepping and the blink that chooses an
// item. Where the list goes and how presses open and close it are the
// caller's.
import { MENU_SEPARATOR, inside, menuSeparator, part } from "./controls.js";
import type { MenuEntry, MenuItem } from "./menubar.js";

/** How an item's keyboard equivalent is shown. */
export type KeyDisplay =
  /** Drawn after the command key symbol; assistive tech reads it as
   * Meta+key (aria-keyshortcuts). */
  | "meta"
  /** Drawn the same; read as Control+key. */
  | "control"
  /** Neither drawn nor announced: Mac OS 8 draws contextual menus
   * without keys (the Finder's Get Info has none there). */
  | "none";

/** Where the pointer is in the open menu tree. */
export interface MenuHit {
  /** Panel index: 0 is the root list, 1 the first submenu, ... */
  readonly panel: number;
  /** Entry index in that panel's entries, separators included. */
  readonly index: number;
  /** Whether the entry can be chosen (for a submenu, it has an
   * enabled entry). */
  readonly enabled: boolean;
  /** Whether the entry opens a submenu. */
  readonly hasSubmenu: boolean;
}

export interface MenuList {
  /** The root ul (.osm-menu.osm-pulldown), appended to <body>. */
  readonly element: HTMLElement;
  /** The highlighted entry in the active panel, -1 for none. Focus
   * stays on that panel's list, which names it to assistive tech
   * (aria-activedescendant). */
  readonly highlighted: number;
  /** Whether a submenu panel (not the root) is active. */
  readonly inSubmenu: boolean;
  /** Whether `node` is in the root list or any open submenu. */
  contains(node: Node): boolean;
  /** The entry under client point (x, y), in the topmost panel there. */
  hitAt(x: number, y: number): MenuHit | null;
  /** Highlight entry `i` of the active panel if it can be chosen, else
   * none. */
  highlight(i: number): void;
  /** Scroll just enough to show the highlighted entry, if any. */
  reveal(): void;
  /** Refit the open submenu panels to the current viewport, closing a
   * panel whose parent item has left view and keeping highlighted rows
   * visible. The root list's own position is the caller's. */
  refit(): void;
  /** Highlight the next item that can be chosen in the active panel,
   * down (1) or up (-1) from the highlighted one, wrapping around. */
  step(d: 1 | -1): void;
  /** Highlight the next enabled item whose title starts with `ch` in
   * the active panel, wrapping around. */
  typeSelect(ch: string): void;
  /** Open the highlighted entry's submenu, if it has one. */
  openSubmenu(): boolean;
  /** Close the active submenu panel, returning to its parent item; false
   * in the root list. */
  closeSubmenu(): boolean;
  /** Move the pointer over (x, y): highlight what is under it, open a
   * hovered item's submenu, and close submenus the pointer left. */
  pointerMove(x: number, y: number): void;
  /** Blink entry `i` of the active panel once, then call `done` with
   * its action (the caller closes the menu and acts). A submenu entry
   * opens its submenu instead. Nothing happens if `i` can't be chosen,
   * and `done` isn't called if the list is removed first. */
  choose(i: number, done: (action: () => void) => void): void;
  /** Choose the entry `hit` names, as choose() does. */
  chooseHit(hit: MenuHit, done: (action: () => void) => void): void;
  /** Take every panel out of the page. */
  remove(): void;
}

/** The chosen item's blink: off, then on again at half time, then the
 * menu goes. */
const BLINK_MS = 100;

/** Edge clearance kept beside a submenu: its 2px shadow. */
const EDGE = 2;

let listSeq = 0;

interface Panel {
  readonly id: string;
  readonly list: HTMLElement;
  readonly entries: readonly MenuEntry[];
  readonly li: readonly HTMLElement[];
  readonly flags: readonly boolean[];
  readonly keys: KeyDisplay;
  readonly parentPanel: number;
  readonly parentIndex: number;
  hi: number;
}

/** Build the root menu for `entries` as a ul with `classes` (added to
 * .osm-menu), named `label`, and append it to <body>. It isn't placed
 * or focused. */
export function openMenuList(entries: readonly MenuEntry[], label: string,
                             classes: string, keys: KeyDisplay): MenuList {
  const subCache = new WeakMap<MenuItem, readonly MenuEntry[]>();
  const subEntriesOf = (e: MenuItem): readonly MenuEntry[] | null => {
    if (e.submenu === undefined) return null;
    const cached = subCache.get(e);
    if (cached) return cached;
    const list = typeof e.submenu === "function" ? e.submenu() : e.submenu;
    subCache.set(e, list);
    return list;
  };
  const itemEnabled = (e: MenuEntry): boolean => {
    if (e === MENU_SEPARATOR) return false;
    if (e.submenu !== undefined) {
      const subs = subEntriesOf(e) ?? [];
      return subs.some(itemEnabled);
    }
    return !!e.action;
  };
  const isEnabled = (p: Panel, i: number): boolean =>
    i >= 0 && i < p.entries.length && p.flags[i] === true;

  function buildPanel(panelEntries: readonly MenuEntry[], panelLabel: string,
                      panelKeys: KeyDisplay, parentPanel: number,
                      parentIndex: number): Panel {
    const id = `osm-menu-${++listSeq}`;
    const list = part("ul", `osm-menu ${classes}` +
      (parentPanel >= 0 ? " osm-submenu" : ""));
    list.id = id;
    list.setAttribute("role", "menu");
    if (panelLabel) list.setAttribute("aria-label", panelLabel);
    list.tabIndex = -1;
    const li: HTMLElement[] = [];
    const flags: boolean[] = [];
    panelEntries.forEach((e, i) => {
      flags[i] = itemEnabled(e);
      const el = e === MENU_SEPARATOR
        ? menuSeparator() : itemElement(e, panelKeys, flags[i]!);
      el.id = `${id}-${i}`;
      list.append(el);
      li.push(el);
    });
    document.body.append(list);
    return {
      id, list, entries: panelEntries, li, flags, keys: panelKeys,
      parentPanel, parentIndex, hi: -1,
    };
  }

  const root = buildPanel(entries, label, keys, -1, -1);
  const panels: Panel[] = [root];
  let active = 0;
  let gone = false;

  const itemEls = (p: Panel): readonly HTMLElement[] => p.li;

  /** Scroll a tall panel just enough to show `li`, without moving the
   * page around it or leaving the scroll outside its range. */
  function scrollToRow(p: Panel, li: HTMLElement | undefined): void {
    const max = p.list.scrollHeight - p.list.clientHeight;
    if (!li || max <= 0) return;
    const box = p.list.getBoundingClientRect();
    const top = box.top + p.list.clientTop;
    const bottom = top + p.list.clientHeight;
    const row = li.getBoundingClientRect();
    let next = p.list.scrollTop;
    if (row.top < top) next -= top - row.top;
    else if (row.bottom > bottom) next += row.bottom - bottom;
    else return;
    p.list.scrollTop = Math.max(0, Math.min(max, next));
  }

  function setHi(panelIndex: number, i: number): void {
    const p = panels[panelIndex];
    if (!p) return;
    p.hi = isEnabled(p, i) ? i : -1;
    itemEls(p).forEach((li, k) => li.classList.toggle("osm-highlight", k === p.hi));
    if (p.hi >= 0) {
      p.list.setAttribute("aria-activedescendant", `${p.id}-${p.hi}`);
      scrollToRow(p, p.li[p.hi]);
    } else {
      p.list.removeAttribute("aria-activedescendant");
    }
  }

  function focusPanel(index: number): void {
    const p = panels[index];
    if (!p) return;
    active = index;
    p.list.focus({ preventScroll: true });
  }

  /** Remove panels deeper than `index`, closing their parent items. */
  function closePanelsAbove(index: number): void {
    while (panels.length > index + 1) {
      const child = panels.pop()!;
      const parent = panels[child.parentPanel];
      parent?.li[child.parentIndex]?.setAttribute("aria-expanded", "false");
      child.list.remove();
    }
    if (active > index) active = index;
  }

  function stepIn(panelIndex: number, d: 1 | -1): void {
    const p = panels[panelIndex];
    if (!p) return;
    const n = p.entries.length;
    for (let k = 1; k <= n; k++) {
      const i = ((p.hi < 0 ? (d > 0 ? -1 : n) : p.hi) + d * k + n * 2) % n;
      if (isEnabled(p, i)) { setHi(panelIndex, i); return; }
    }
  }

  function positionSubmenu(child: Panel, parentIndex: number,
                           itemIndex: number): void {
    const parent = panels[parentIndex]!;
    const li = parent.li[itemIndex]!;
    const liRect = li.getBoundingClientRect();
    const parentRect = parent.list.getBoundingClientRect();
    const rootEl = document.documentElement;
    const vw = rootEl.clientWidth || window.innerWidth;
    const vh = rootEl.clientHeight || window.innerHeight;
    const scrolled = child.list.scrollTop;
    child.list.style.maxHeight = "";
    child.list.style.overflowY = "";
    child.list.style.overflowX = "";
    const w = child.list.offsetWidth;
    const h = child.list.offsetHeight;
    let left = parentRect.right;
    if (left + w + EDGE > vw) left = parentRect.left - w;
    left = Math.max(0, Math.min(Math.round(left), vw - w - EDGE));
    let top = Math.round(liRect.top);
    if (top + h > vh - EDGE) top = Math.max(0, vh - EDGE - h);
    top = Math.min(top, Math.max(0, vh - EDGE));
    child.list.style.left = `${left}px`;
    child.list.style.top = `${top}px`;
    const avail = Math.max(0, vh - top - EDGE);
    if (h > avail) {
      child.list.style.maxHeight = `${avail}px`;
      child.list.style.overflowY = "auto";
      child.list.style.overflowX = "hidden";
      child.list.scrollTop = scrolled;
    } else {
      child.list.scrollTop = 0;
    }
  }

  /** Refit open submenus to the viewport; close one whose parent item
   * left view; keep highlighted rows visible. */
  function refit(): void {
    if (gone) return;
    const rootEl = document.documentElement;
    const vw = rootEl.clientWidth || window.innerWidth;
    const vh = rootEl.clientHeight || window.innerHeight;
    for (let pi = 1; pi < panels.length; pi++) {
      const child = panels[pi]!;
      const parentIndex = child.parentPanel;
      const parent = panels[parentIndex]!;
      const pr = parent.list.getBoundingClientRect();
      const ir = parent.li[child.parentIndex]?.getBoundingClientRect();
      const pTop = Math.max(0, pr.top);
      const pBottom = Math.min(vh, pr.bottom);
      const pLeft = Math.max(0, pr.left);
      const pRight = Math.min(vw, pr.right);
      const visible = pr.right > 0 && pr.left < vw && pr.bottom > 0 &&
        pr.top < vh && ir !== undefined && ir.bottom > pTop &&
        ir.top < pBottom && ir.right > pLeft && ir.left < pRight;
      if (!visible) {
        closePanelsAbove(parentIndex);
        active = parentIndex;
        panels[parentIndex]?.list.focus({ preventScroll: true });
        break;
      }
      positionSubmenu(child, parentIndex, child.parentIndex);
    }
    for (const p of panels) if (p.hi >= 0) scrollToRow(p, p.li[p.hi]);
  }

  function openSubmenuAt(panelIndex: number, itemIndex: number,
                         highlightFirst: boolean): boolean {
    const p = panels[panelIndex];
    if (!p || !isEnabled(p, itemIndex)) return false;
    const e = p.entries[itemIndex];
    if (e === undefined || e === MENU_SEPARATOR || e.submenu === undefined)
      return false;
    const existing = panels[panelIndex + 1];
    if (existing && existing.parentPanel === panelIndex &&
        existing.parentIndex === itemIndex) {
      closePanelsAbove(panelIndex + 1);
      focusPanel(panelIndex + 1);
      if (highlightFirst) stepIn(panelIndex + 1, 1);
      return true;
    }
    closePanelsAbove(panelIndex);
    const subs = subEntriesOf(e);
    if (!subs) return false;
    const child = buildPanel(subs, e.title, p.keys, panelIndex, itemIndex);
    panels.push(child);
    p.li[itemIndex]?.setAttribute("aria-expanded", "true");
    positionSubmenu(child, panelIndex, itemIndex);
    focusPanel(panels.length - 1);
    if (highlightFirst) stepIn(panels.length - 1, 1);
    return true;
  }

  /** Choose a specific panel's entry. */
  function chooseAt(panelIndex: number, i: number,
                    done: (action: () => void) => void): void {
    const p = panels[panelIndex];
    if (!p || gone || !isEnabled(p, i)) return;
    const e = p.entries[i];
    if (e === undefined || e === MENU_SEPARATOR) return;
    if (e.submenu !== undefined) {
      openSubmenuAt(panelIndex, i, true);
      return;
    }
    const action = e.action!;
    setHi(panelIndex, -1);
    setTimeout(() => {
      if (!gone && panels[panelIndex] === p) setHi(panelIndex, i);
    }, BLINK_MS / 2);
    setTimeout(() => { if (!gone) done(action); }, BLINK_MS);
  }

  function clearDeepHighlight(from: number): void {
    for (let k = from; k < panels.length; k++) setHi(k, -1);
  }

  function hitAt(x: number, y: number): MenuHit | null {
    if (gone) return null;
    for (let pi = panels.length - 1; pi >= 0; pi--) {
      const p = panels[pi]!;
      if (!inside(p.list, x, y)) continue;
      const index = p.li.findIndex((li) => inside(li, x, y));
      if (index < 0) continue;
      const e = p.entries[index];
      return {
        panel: pi, index,
        enabled: isEnabled(p, index),
        hasSubmenu: e !== undefined && e !== MENU_SEPARATOR &&
          e.submenu !== undefined,
      };
    }
    return null;
  }

  return {
    element: root.list,
    get highlighted() { return panels[active]?.hi ?? -1; },
    get inSubmenu() { return active > 0; },
    contains(node) {
      return panels.some((p) => p.list.contains(node));
    },
    hitAt,
    highlight(i) { setHi(active, i); },
    reveal() {
      const p = panels[active];
      if (p && p.hi >= 0) scrollToRow(p, p.li[p.hi]);
    },
    refit,
    step(d) { stepIn(active, d); },
    typeSelect(ch) {
      const p = panels[active];
      if (!p) return;
      const n = p.entries.length;
      const k = ch.toLowerCase();
      for (let d = 0; d < n; d++) {
        const i = (p.hi + 1 + d + n) % n;
        const e = p.entries[i];
        if (!isEnabled(p, i) || e === undefined || e === MENU_SEPARATOR)
          continue;
        if (e.title.toLowerCase().startsWith(k)) {
          setHi(active, i);
          return;
        }
      }
    },
    openSubmenu() {
      const p = panels[active];
      if (!p || p.hi < 0) return false;
      return openSubmenuAt(active, p.hi, false);
    },
    closeSubmenu() {
      if (active === 0) return false;
      const child = panels.pop()!;
      const parent = panels[child.parentPanel]!;
      parent.li[child.parentIndex]?.setAttribute("aria-expanded", "false");
      child.list.remove();
      active = child.parentPanel;
      focusPanel(active);
      setHi(active, child.parentIndex);
      return true;
    },
    pointerMove(x, y) {
      if (gone) return;
      const hit = hitAt(x, y);
      if (!hit) {
        closePanelsAbove(0);
        setHi(0, -1);
        focusPanel(0);
        return;
      }
      if (hit.panel < panels.length - 1) {
        const child = panels[hit.panel + 1]!;
        if (child.parentPanel === hit.panel &&
            child.parentIndex === hit.index && hit.enabled) {
          setHi(hit.panel, hit.index);
          clearDeepHighlight(hit.panel + 1);
          return;
        }
        closePanelsAbove(hit.panel);
      }
      if (active !== hit.panel) focusPanel(hit.panel);
      setHi(hit.panel, hit.index);
      const p = panels[hit.panel];
      const e = p?.entries[hit.index];
      if (hit.enabled && hit.hasSubmenu && e !== undefined &&
          e !== MENU_SEPARATOR) {
        openSubmenuAt(hit.panel, hit.index, false);
      }
    },
    choose(i, done) { chooseAt(active, i, done); },
    chooseHit(hit, done) { chooseAt(hit.panel, hit.index, done); },
    remove() {
      gone = true;
      for (const p of panels) {
        if (p.parentPanel >= 0)
          panels[p.parentPanel]?.li[p.parentIndex]
            ?.setAttribute("aria-expanded", "false");
      }
      while (panels.length) panels.pop()!.list.remove();
    },
  };
}

function itemElement(e: MenuItem, keys: KeyDisplay, enabled: boolean): HTMLElement {
  const li = part("li", "osm-menu-item");
  li.textContent = e.title;
  // The check mark is generated content, so name the item explicitly:
  // otherwise checked items read as "check mark Title".
  li.setAttribute("aria-label", e.title);
  li.setAttribute("role", e.checked === undefined ? "menuitem"
                                                  : "menuitemcheckbox");
  if (e.checked !== undefined)
    li.setAttribute("aria-checked", String(e.checked));
  if (e.submenu !== undefined) {
    li.classList.add("osm-has-submenu");
    li.setAttribute("aria-haspopup", "menu");
    li.setAttribute("aria-expanded", "false");
  }
  if (!enabled) li.setAttribute("aria-disabled", "true");
  if (e.key && keys !== "none") {
    // The symbol and letter are drawn; assistive tech reads the
    // shortcut from aria-keyshortcuts instead.
    li.classList.add("osm-has-key");
    const key = part("span", "osm-menu-key");
    key.textContent = `⌘${e.key.toUpperCase()}`;
    key.setAttribute("aria-hidden", "true");
    li.append(key);
    const modifier = keys === "meta" ? "Meta" : "Control";
    li.setAttribute("aria-keyshortcuts", `${modifier}+${e.key.toUpperCase()}`);
  }
  return li;
}
