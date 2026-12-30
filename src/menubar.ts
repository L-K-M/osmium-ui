// The Mac OS 8 menu bar: Charcoal titles on the Platinum bar, and
// pull-down menus drawn like the pop-up menus (.osm-menu), with dimmed
// items, check marks, separators and keyboard equivalents. Menus are
// "sticky" as in Mac OS 8: a click on a title leaves its menu open, a
// press-drag-release chooses, and while a menu is open, moving over
// another title switches to it. From the keyboard, Return, Space or
// Down Arrow on a title opens its menu; while closed, the arrow keys
// move between the titles (Home and End go to the ends), and while a
// menu is open the arrow keys move through items and menus, Return
// chooses and Escape closes. A keyboard
// equivalent (Command, or Control where there is no Command key, plus
// the item's key) chooses its item without opening the menu, the menu's
// title flashing as MenuKey's HiliteMenu makes it. The open menu's
// list (items, highlight, arrow-key stepping, the chosen item's blink)
// is menu.ts's, shared with contextual menus (contextmenu.ts).
//
// Geometry, from Mac OS 8.0 screenshots: titles are spaced 13px apart
// (pen to pen minus advance); a title's highlight runs 9px either side
// of its text, rows 0..18 of the 20px bar; its menu hangs from the
// highlight's left edge, its top outline on the bar's bottom line.
// Keyboard equivalents, from SimpleText 1.4's File, Edit and Help menus
// in Mac OS 8.0: the command key symbol's ink starts 31px left of the
// menu's right black line and the key letter's pen 21px left of it, and
// an item with a key needs its text width plus 61px of menu (outline
// included), 32px more than one without (text plus 29px).
import {
  MENU_SEPARATOR, inside, part, swallowClick, textWidth,
} from "./controls.js";
import type { MenuSeparator } from "./controls.js";
import { installOsmium } from "./install.js";
import { openMenuList } from "./menu.js";
import type { MenuHit, MenuList } from "./menu.js";
import { clampMenuLeft, fitMenuHeight, menuViewport } from "./menuplace.js";
import { closeWhenModal, isMenuOpen, isModal } from "./modal.js";

/** What a keyboard equivalent does to the browser's own handling of the
 * keystroke. */
export type KeyDispatch =
  /** Cancel it and run the item's action (the default). */
  | "action"
  /** Leave the keystroke to the browser and don't run the action; the
   * menu title still flashes. For Cut, Copy and Paste while a text field
   * has the keyboard: the browser's own clipboard commands need no
   * clipboard permission, which a script's do. */
  | "browser";

export interface MenuItem {
  readonly title: string;
  /** Omitted: the item is drawn dimmed and can't be chosen. */
  readonly action?: () => void;
  /** A keyboard equivalent: one character, drawn after the command key
   * symbol at the menu's right edge (also where Control is the
   * modifier; aria-keyshortcuts names the real one). Letters match either case, without
   * Shift. Only an enabled item takes its key; a dimmed one leaves the
   * keystroke to the browser. */
  readonly key?: string;
  /** What the key does; defaults to "action". */
  readonly keyDispatch?: KeyDispatch;
  /** Drawn with a check mark (a Font menu's current font, say). */
  readonly checked?: boolean;
  /** Submenu entries, shown beside this item with a right-pointing
   * triangle. The item has no action of its own and is enabled when at
   * least one submenu entry is enabled. A function is called once per
   * open menu. */
  readonly submenu?: readonly MenuEntry[] | (() => readonly MenuEntry[]);
}

/** An item, or MENU_SEPARATOR for a dividing line. */
export type MenuEntry = MenuItem | MenuSeparator;

export interface Menu {
  /** The title text, or its accessible name when `icon` is given. */
  readonly title: string;
  /** A 16 x 16 sprite registered with registerSprites, drawn instead of
   * the title text (the Apple menu's apple, say). */
  readonly icon?: string;
  /** Built each time the menu opens or a key equivalent is typed, so
   * items reflect current state. */
  items(): readonly MenuEntry[];
}

/** Which modifier makes a keyboard equivalent. */
export type CommandKey =
  /** Command on Apple platforms, Control elsewhere. */
  | "auto"
  /** Command (metaKey): a WKWebView app, say. */
  | "meta"
  /** Control (ctrlKey). */
  | "control";

export interface MenuBarOptions {
  /** Defaults to "auto". */
  readonly commandKey?: CommandKey;
}

export interface OsmiumMenuBar {
  readonly element: HTMLElement;
  /** Replace the menus (an application's own while its window is in
   * front, say). An open menu closes first. If a title or an open menu
   * had the keyboard, the new title at the same position (or the last
   * one) takes focus back. Throws after destroy(). */
  setMenus(menus: readonly Menu[]): void;
  /** Close any open menu, remove every title and listener the bar
   * added, and take the osm-menubar class and role off the element, so
   * another bar can be mounted on a fresh element. Does nothing the
   * second time. */
  destroy(): void;
}

/** Where the first title's text starts, and the gap between titles. */
const FIRST_PEN = 14;
const TITLE_GAP = 13;
/** Highlight margin either side of a title. */
const TITLE_PAD = 9;
/** Icon titles are 16px wide. */
const ICON_W = 16;
/** The bar's bottom line, where menus hang from. */
const MENU_TOP = 19;
/** Narrowest gap between title texts, and narrowest padding beside a
 * title, when a menu bar has to fit a narrow page. A title's box is
 * its text plus `pad` either side, so `gap` must stay at least `pad`
 * or the box would cover the neighbour's letters and take its clicks. */
const MIN_GAP = 4;
const MIN_PAD = 2;

/** How a menu bar fits its titles into `width` pixels: where the first
 * text pen starts, the gap after each title's text, and the padding
 * either side of it. Exact measured spacing (14, 13, 9) when it fits;
 * otherwise the gap closes first, with the padding no wider than the
 * gap, then the first pen moves in; if even the minimum spacing does
 * not fit the bar scrolls sideways. A pure helper exported for tests;
 * width <= 0 means unmeasured and uses the normal spacing. */
export interface MenuBarFit {
  readonly firstPen: number;
  readonly gap: number;
  readonly pad: number;
}

export function fitMenuBar(widths: readonly number[], width: number):
    MenuBarFit {
  const normal = { firstPen: FIRST_PEN, gap: TITLE_GAP, pad: TITLE_PAD };
  const n = widths.length;
  if (!n || width <= 0) return normal;
  const sum = widths.reduce((a, b) => a + b, 0);
  const total = (f: number, g: number, p: number): number =>
    f + sum + Math.max(0, n - 1) * g + p;
  const fits = (f: number, g: number, p: number): boolean =>
    total(f, g, p) <= width;
  if (fits(FIRST_PEN, TITLE_GAP, TITLE_PAD)) return normal;
  // Close the gap first, keeping the padding no larger than the gap.
  for (let g = TITLE_GAP - 1; g >= MIN_GAP; g--) {
    const p = Math.min(TITLE_PAD, g);
    if (fits(FIRST_PEN, g, p)) return { firstPen: FIRST_PEN, gap: g, pad: p };
  }
  // At the minimum gap, tighten the padding before moving inward.
  for (let p = MIN_GAP - 1; p >= MIN_PAD; p--)
    if (fits(FIRST_PEN, MIN_GAP, p))
      return { firstPen: FIRST_PEN, gap: MIN_GAP, pad: p };
  for (let f = FIRST_PEN - 1; f >= MIN_PAD; f--)
    if (fits(f, MIN_GAP, MIN_PAD))
      return { firstPen: f, gap: MIN_GAP, pad: MIN_PAD };
  return { firstPen: MIN_PAD, gap: MIN_GAP, pad: MIN_PAD };
}
/** How long a title stays highlighted after its key equivalent. */
const KEY_FLASH_MS = 100;
/** KeyboardEvent.keyCode of a keydown an input method is handling. */
const IME_KEY_CODE = 229;

/** The modifier "auto" stands for on a platform (navigator.platform). */
export function commandModifier(platform: string): "meta" | "control" {
  return /Mac|iPhone|iPad|iPod/.test(platform) ? "meta" : "control";
}

/** Whether a modal <dialog> (showModal) is open that doesn't hold
 * `el`: the page outside it is inert to the reader, though document
 * listeners still hear its keys. Engines without :modal (Safari before
 * 15.6) can't tell such a dialog from one shown with show(), and count
 * none. */
function underModalDialog(el: Element): boolean {
  for (const d of Array.from(document.querySelectorAll("dialog[open]"))) {
    if (d.contains(el)) continue;
    try {
      if (d.matches(":modal")) return true;
    } catch {
      // :modal unsupported: see above.
    }
  }
  return false;
}

/** The element a key event is aimed at, if it is one. */
function keyTarget(e: KeyboardEvent): Element | null {
  return e.target instanceof Element ? e.target : null;
}

/** Whether the modifier keydown `e` carries is exactly `modifier`. */
function hasModifier(e: KeyboardEvent, modifier: "meta" | "control"): boolean {
  const meta = modifier === "meta";
  return !e.altKey && e.metaKey === meta && e.ctrlKey !== meta;
}

/** Whether `e` types `key` directly: the same character in either case,
 * with no Shift for a letter. */
function isExactKey(e: KeyboardEvent, key: string): boolean {
  if (e.key.length !== 1) return false;
  const letter = e.key.toLowerCase() !== e.key.toUpperCase();
  if (letter && e.shiftKey) return false;
  return e.key.toLowerCase() === key.toLowerCase();
}

/** Whether `e` is the physical key position of an ASCII letter or digit
 * `key` on a layout that types a non-Latin letter or number there, with
 * no Shift. Accented Latin and punctuation are the character typed, not
 * another script laid over the key. */
function isKeyPosition(e: KeyboardEvent, key: string): boolean {
  if (e.shiftKey || !/^[A-Za-z0-9]$/.test(key)) return false;
  if (e.key.length !== 1) return false;
  if (/^[A-Za-z0-9]$/.test(e.key) || /^\p{Script=Latin}$/u.test(e.key))
    return false;
  if (!/^[\p{L}\p{N}]$/u.test(e.key)) return false;
  const code = /^[A-Za-z]$/.test(key)
    ? `Key${key.toUpperCase()}` : `Digit${key}`;
  return e.code === code;
}

/** Whether keydown `e` types key equivalent `key` with `modifier`: that
 * modifier alone (Shift too for a character that needs it, never for a
 * letter), and the key in either case. On a layout that types a
 * non-Latin letter or number, an ASCII letter or digit key also matches
 * the physical key position (e.code), as Mac menu shortcuts keep working
 * on such layouts. */
export function typesKey(e: KeyboardEvent, key: string,
                         modifier: "meta" | "control"): boolean {
  if (!hasModifier(e, modifier)) return false;
  return isExactKey(e, key) || isKeyPosition(e, key);
}

/** Make `bar` (styled .osm-menubar, 20px tall; place it along the top
 * of the page) a menu bar with `menus`, left to right. Anything else
 * appended to the bar, a clock say, is the app's to place. Removing
 * the bar from the page ends it; mount a fresh element to show one
 * again. Keyboard equivalents act while the bar is in the page, no
 * alert is up (showAlert), no pop-up or menu bar menu is open, no
 * modal <dialog> without the bar in it is open (showModal) and the
 * bar isn't inert (under an app's own modal dialog, say). */
export function mountMenuBar(bar: HTMLElement, initial: readonly Menu[],
                             options: MenuBarOptions = {}): OsmiumMenuBar {
  const commandKey = options.commandKey ?? "auto";
  if (!["auto", "meta", "control"].includes(commandKey))
    throw new RangeError(`command key ${JSON.stringify(commandKey)} must be ` +
                         '"auto", "meta" or "control"');
  const modifier = commandKey === "auto"
    ? commandModifier(navigator.platform) : commandKey;
  bar.classList.add("osm-menubar");
  bar.setAttribute("role", "menubar");

  let menus: readonly Menu[] = [];
  let titles: HTMLButtonElement[] = [];
  let destroyed = false;
  const gone = new AbortController();

  function build(next: readonly Menu[]): void {
    for (const t of titles) t.remove();
    menus = next;
    titles = menus.map((m, i) => {
      const t = part("button", "osm-menubar-title") as HTMLButtonElement;
      t.type = "button";
      t.setAttribute("role", "menuitem");
      t.setAttribute("aria-haspopup", "menu");
      t.setAttribute("aria-expanded", "false");
      t.tabIndex = i === 0 ? 0 : -1;
      if (m.icon) {
        const icon = part("span", "osm-menubar-icon");
        icon.style.backgroundImage = `var(--osm-sprite-${m.icon})`;
        t.append(icon);
        t.setAttribute("aria-label", m.title);
      } else {
        t.textContent = m.title;
      }
      t.addEventListener("keydown", (e) => {
        if (open >= 0 || e.metaKey || e.ctrlKey || e.altKey) return;
        if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
          e.preventDefault();
          const n = titles.length;
          if (!n) return;
          const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1
            : e.key === "ArrowRight" ? (i + 1) % n : (i - 1 + n) % n;
          focusTitle(next);
          return;
        }
        if (!["Enter", " ", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        start(i);
        menu?.step(1);
      });
      return t;
    });
    // Before anything else the app appended (a clock), which it places.
    bar.prepend(...titles);
    layout();
  }

  /** Make title `i` the menu bar's one tab stop and give it focus. */
  function focusTitle(i: number): void {
    titles.forEach((t, k) => { t.tabIndex = k === i ? 0 : -1; });
    titles[i]?.focus();
  }

  // Titles sit at measured pens, so the layout waits for the fonts. A
  // narrow bar closes the gaps and padding, then scrolls sideways.
  function layout(): void {
    const widths = menus.map((m, i) => m.icon ? ICON_W
      : textWidth(titles[i]!.textContent ?? "", titles[i]!));
    const width = bar.clientWidth || Math.round(bar.getBoundingClientRect().width);
    const fit = fitMenuBar(widths, width);
    let pen = fit.firstPen;
    menus.forEach((_m, i) => {
      const t = titles[i]!;
      const w = widths[i]!;
      t.style.left = `${pen - fit.pad}px`;
      t.style.width = `${w + 2 * fit.pad}px`;
      t.style.paddingLeft = `${fit.pad}px`;
      pen += w + fit.gap;
    });
    placeOpenMenu();
  }

  // ---- the open menu ----------------------------------------------------
  let open = -1;
  let menu: MenuList | null = null;
  // Where the keyboard goes back to when the menu closes.
  let returnFocus: Element | null = null;
  // Unregisters close from the alerts' menu closing (modal.ts).
  let unwatchModal: (() => void) | null = null;

  build(initial);
  const resize = new ResizeObserver(() => {
    if (!bar.isConnected) { resize.disconnect(); return; }
    layout();
  });
  resize.observe(bar);
  gone.signal.addEventListener("abort", () => resize.disconnect(), { once: true });
  void installOsmium().catch(() => {}).finally(layout);

  function show(i: number): void {
    if (i === open) return;
    hide();
    open = i;
    const t = titles[i]!;
    t.classList.add("osm-open");
    t.setAttribute("aria-expanded", "true");
    menu = openMenuList(menus[i]!.items(), menus[i]!.title, "osm-pulldown",
                        modifier);
    placeOpenMenu();
    menu.element.focus({ preventScroll: true });
  }

  /** Place the open root menu under its title, clamped to the viewport
   * and capped when taller than the space left, then refit any submenus. */
  function placeOpenMenu(): void {
    if (open < 0 || !menu) return;
    const list = menu.element;
    const r = titles[open]!.getBoundingClientRect();
    const barTop = Math.round(bar.getBoundingClientRect().top);
    const vp = menuViewport();
    const top = Math.max(0, barTop + MENU_TOP);
    const left = clampMenuLeft(r.left, list.offsetWidth, vp.w);
    const before = `${list.style.left}|${list.style.top}|` +
      `${list.style.maxHeight}|${list.style.overflowX}|${list.style.overflowY}`;
    list.style.left = `${left}px`;
    list.style.top = `${top}px`;
    fitMenuHeight(list, top, vp.h);
    const after = `${list.style.left}|${list.style.top}|` +
      `${list.style.maxHeight}|${list.style.overflowX}|${list.style.overflowY}`;
    if (menu.inSubmenu) menu.refit();
    else if (before !== after && menu.highlighted >= 0) menu.reveal();
  }

  /** Whether the bar or its open title has scrolled out of view. */
  function barGone(): boolean {
    if (open < 0 || !bar.isConnected) return true;
    const t = titles[open];
    if (!t || !t.isConnected) return true;
    const vp = menuViewport();
    const b = bar.getBoundingClientRect();
    const r = t.getBoundingClientRect();
    return b.bottom <= 0 || b.top >= vp.h || r.right <= 0 || r.left >= vp.w;
  }

  function onMenuScroll(e: Event): void {
    if (open < 0 || !menu) return;
    if (e.target instanceof Node && menu.contains(e.target)) return;
    if (barGone()) { close(); return; }
    placeOpenMenu();
  }

  function onMenuResize(): void {
    if (open < 0 || !menu) return;
    if (barGone()) { close(); return; }
    placeOpenMenu();
  }

  function hide(): void {
    if (open < 0) return;
    titles[open]?.classList.remove("osm-open");
    titles[open]?.setAttribute("aria-expanded", "false");
    menu?.remove();
    menu = null;
    open = -1;
  }

  function close(): void {
    const hadFocus = menu?.contains(document.activeElement as Node) ?? false;
    hide();
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("scroll", onMenuScroll, true);
    window.removeEventListener("resize", onMenuResize);
    window.removeEventListener("blur", close);
    unwatchModal?.();
    unwatchModal = null;
    if (hadFocus && returnFocus instanceof HTMLElement) returnFocus.focus();
    else if (hadFocus) (document.activeElement as HTMLElement | null)?.blur();
    returnFocus = null;
  }

  function start(i: number): void {
    returnFocus = document.activeElement;
    show(i);
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("scroll", onMenuScroll, true);
    window.addEventListener("resize", onMenuResize);
    window.addEventListener("blur", close);
    unwatchModal ??= closeWhenModal(close);
  }

  /** Blink the chosen item once, close the menu, then act. */
  function choose(i: number): void {
    menu?.choose(i, (action) => {
      close();
      action();
    });
  }

  function chooseHit(hit: MenuHit): void {
    menu?.chooseHit(hit, (action) => {
      close();
      action();
    });
  }

  function titleAt(x: number, y: number): number {
    return titles.findIndex((t) => inside(t, x, y));
  }

  // Pointer tracking while a menu is open: over the bar, the title
  // under the pointer takes over; over the menu, items highlight and
  // submenus open.
  function track(x: number, y: number): void {
    const t = titleAt(x, y);
    if (t >= 0 && t !== open) show(t);
    menu?.pointerMove(x, y);
  }

  bar.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const i = titleAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    if (open === i) { close(); return; }
    if (open < 0) start(i); else show(i);
    const x0 = e.clientX, y0 = e.clientY;
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      if (ev.type === "pointercancel") return;
      // A click leaves the menu open; a drag chooses where it ends.
      const moved = Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 3;
      if (!moved || titleAt(ev.clientX, ev.clientY) >= 0) return;
      const hit = menu?.hitAt(ev.clientX, ev.clientY);
      if (hit?.enabled) chooseHit(hit); else close();
    };
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
  }, { signal: gone.signal });

  // The bar's pointer and key tracking is the document's: a bar taken
  // out of the page closes its open menu and drops those listeners at
  // the next pointer move or key press, for good. To show a menu bar
  // again, mount a fresh element.
  // A narrow bar scrolls sideways when a wheel or trackpad gesture runs
  // over it and some titles still don't fit.
  bar.addEventListener("wheel", (e) => {
    if (bar.scrollWidth <= bar.clientWidth) return;
    const d = e.deltaX || e.deltaY;
    if (!d) return;
    bar.scrollLeft += d;
    e.preventDefault();
  }, { passive: false, signal: gone.signal });
  function detached(): boolean {
    if (bar.isConnected) return false;
    resize.disconnect();
    close();
    gone.abort();
    return true;
  }

  // An open menu follows the pointer, pressed or not (sticky menus).
  document.addEventListener("pointermove", (e) => {
    if (!detached() && open >= 0) track(e.clientX, e.clientY);
  }, { signal: gone.signal });

  // A press anywhere but on a title or in the menu closes the menu and
  // does nothing else; one inside the menu chooses on release.
  function onOutside(e: PointerEvent): void {
    if (titleAt(e.clientX, e.clientY) >= 0) return; // the bar's own
    if (menu?.contains(e.target as Node)) {
      e.preventDefault();
      const up = (ev: PointerEvent) => {
        window.removeEventListener("pointerup", up, true);
        const hit = menu?.hitAt(ev.clientX, ev.clientY);
        if (hit?.enabled) chooseHit(hit);
      };
      window.addEventListener("pointerup", up, true);
      return;
    }
    e.stopPropagation();
    e.preventDefault();
    close();
    swallowClick();
  }

  // Keyboard, while a menu is open: arrows move through items,
  // submenus and menus, Return chooses, Escape closes.
  document.addEventListener("keydown", (e) => {
    if (detached() || open < 0 || !menu) return;
    if (e.key === "ArrowDown") menu.step(1);
    else if (e.key === "ArrowUp") menu.step(-1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const d = e.key === "ArrowLeft" ? -1 : 1;
      if (d < 0 && menu.closeSubmenu()) {
        // back to the parent item
      } else if (d > 0 && menu.openSubmenu()) {
        menu.step(1);
      } else if (!menu.inSubmenu) {
        show((open + d + menus.length) % menus.length);
        menu.step(1);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (menu.highlighted >= 0 && !e.repeat) choose(menu.highlighted);
    } else if (e.key === "Escape" || e.key === "Tab") close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true, signal: gone.signal });

  // ---- keyboard equivalents ---------------------------------------------
  // In the bubble phase, after the target's own handlers: a keystroke a
  // control already handled (preventDefault) is left alone, and so is
  // any key no enabled item claims, which keeps the browser's shortcuts
  // and a text field's editing keys working. The action runs within the
  // keystroke's user activation, which clipboard access needs.
  let flashing: { title: HTMLElement; timer: ReturnType<typeof setTimeout> }
    | null = null;
  function flash(i: number): void {
    if (flashing) {
      clearTimeout(flashing.timer);
      if (titles[open] !== flashing.title)
        flashing.title.classList.remove("osm-open");
    }
    const title = titles[i]!;
    title.classList.add("osm-open");
    flashing = {
      title,
      timer: setTimeout(() => {
        if (titles[open] !== title) title.classList.remove("osm-open");
        flashing = null;
      }, KEY_FLASH_MS),
    };
  }

  document.addEventListener("keydown", (e) => {
    if (detached() || open >= 0 || e.defaultPrevented || e.repeat) return;
    if (!e.metaKey && !e.ctrlKey) return;
    if (e.isComposing || e.keyCode === IME_KEY_CODE) return;
    // No item can take a named key, so Control-Left and the like build
    // no menus.
    if (e.key.length !== 1) return;
    if (!hasModifier(e, modifier)) return;
    if (isModal() || bar.closest("[inert]") || underModalDialog(bar)) return;
    // An open menu (a pop-up's, or another bar's) takes no key
    // equivalents, as Mac OS menus don't while tracking: an action
    // could hide the menu's window and leave the menu behind.
    if (isMenuOpen() || keyTarget(e)?.closest(".osm-menu")) return;
    // Evaluate each menu and submenu provider once, flattening enabled
    // leaf commands. Exact matches across all menus take priority over
    // the non-Latin key-position fallback.
    const commands: { menu: number; entry: MenuItem }[] = [];
    const subCache = new Map<
      readonly MenuEntry[] | (() => readonly MenuEntry[]),
      readonly MenuEntry[]>();
    const collect = (entries: readonly MenuEntry[], menu: number): void => {
      for (const entry of entries) {
        if (entry === MENU_SEPARATOR) continue;
        if (entry.submenu !== undefined) {
          let subs = subCache.get(entry.submenu);
          if (!subs) {
            subs = typeof entry.submenu === "function"
              ? entry.submenu() : entry.submenu;
            subCache.set(entry.submenu, subs);
          }
          collect(subs, menu);
        } else if (entry.action && entry.key) {
          commands.push({ menu, entry });
        }
      }
    };
    menus.forEach((m, i) => collect(m.items(), i));
    const take = (c: { menu: number; entry: MenuItem }): void => {
      flash(c.menu);
      if ((c.entry.keyDispatch ?? "action") === "browser") return;
      e.preventDefault();
      c.entry.action!();
    };
    const exact = commands.find((c) => isExactKey(e, c.entry.key!));
    if (exact) { take(exact); return; }
    const positioned = commands.find((c) => isKeyPosition(e, c.entry.key!));
    if (positioned) take(positioned);
  }, { signal: gone.signal });

  return {
    element: bar,
    setMenus(next) {
      if (destroyed) throw new Error("this menu bar was destroyed");
      const before = document.activeElement;
      let focusIndex = before instanceof HTMLElement
        ? titles.indexOf(before as HTMLButtonElement) : -1;
      const menuOpen = open >= 0;
      const openIndex = open;
      const menuHadFocus = menu !== null && before instanceof Node &&
        menu.element.contains(before);
      const cameFromTitle = menuOpen &&
        returnFocus instanceof HTMLElement &&
        titles.indexOf(returnFocus as HTMLButtonElement) >= 0;
      close();
      if (focusIndex < 0 && menuOpen) {
        if (menuHadFocus && cameFromTitle && openIndex >= 0)
          focusIndex = openIndex;
        else {
          const restored = document.activeElement;
          if (restored instanceof HTMLElement)
            focusIndex = titles.indexOf(restored as HTMLButtonElement);
        }
      }
      build(next);
      if (focusIndex >= 0 && titles.length) {
        focusTitle(Math.min(focusIndex, titles.length - 1));
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      close();
      gone.abort();
      if (flashing) {
        clearTimeout(flashing.timer);
        flashing.title.classList.remove("osm-open");
        flashing = null;
      }
      for (const t of titles) t.remove();
      titles = [];
      menus = [];
      bar.classList.remove("osm-menubar");
      bar.removeAttribute("role");
      // Lets a layout observer added by another module disconnect.
      bar.dispatchEvent(new Event("osm-menubar-destroy"));
    },
  };
}
