// Mac OS 8 control behavior for Osmium UI: press tracking the
// Control Manager way, push-button title layout, the default button's
// Return key, pop-up menus, scroll bars and list boxes. Looks come
// from osmium.css; native elements (<button>, checkbox and range
// inputs) are used wherever one exists so focus, keyboard and
// assistive tech keep working.
import { installOsmium } from "./install.js";
import { clampMenuLeft, fitMenuHeight, menuViewport } from "./menuplace.js";
import { closeWhenModal, isModal } from "./modal.js";

// part, inside, textWidth and swallowClick are also menubar.ts's.

export function part(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

export function inside(el: Element, x: number, y: number): boolean {
  const r = el.getBoundingClientRect();
  return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
}

/** Track a press on `el`: it shows pressed (osm-pressed) while a
 * primary-button press that started on it is over it, and `action`
 * runs if the press ends over it — releasing outside cancels.
 * Keyboard and assistive-tech activation (a click with no pointer
 * behind it) runs `action` directly. Returns a function that removes
 * the listeners and ends a press in progress. */
export function trackPress(el: HTMLElement,
                           action: () => void): () => void {
  let endPress: (() => void) | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || isDisabled(el)) return;
    e.preventDefault(); // no focus ring or text selection from a click
    e.stopPropagation(); // e.g. a titlebar drag underneath
    el.setPointerCapture?.(e.pointerId);
    const stop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      el.removeEventListener("lostpointercapture", end);
      el.classList.remove("osm-pressed");
      if (endPress === stop) endPress = null;
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId)
        el.classList.toggle("osm-pressed", inside(el, ev.clientX, ev.clientY));
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      stop();
      if (ev.type === "pointerup" && inside(el, ev.clientX, ev.clientY) &&
          !isDisabled(el))
        action();
    };
    endPress?.();
    endPress = stop;
    el.classList.add("osm-pressed");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
  };
  const onClick = (e: MouseEvent) => {
    if (e.detail === 0 && !isDisabled(el)) action();
  };
  const onRepeat = (e: KeyboardEvent) => {
    if (e.key === "Enter" && e.repeat && e.target === el) e.preventDefault();
  };
  el.addEventListener("keydown", onRepeat);
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("click", onClick);
  return () => {
    endPress?.();
    el.removeEventListener("keydown", onRepeat);
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("click", onClick);
  };
}

/** Pressed highlight only, for controls whose activation is native
 * (a checkbox's label toggles its input on click). */
export function trackHighlight(el: HTMLElement): void {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || isDisabled(el)) return;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId)
        el.classList.toggle("osm-pressed", inside(el, ev.clientX, ev.clientY));
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      el.classList.remove("osm-pressed");
    };
    el.classList.add("osm-pressed");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  });
}

function isDisabled(el: Element): boolean {
  return (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("aria-disabled") === "true" ||
    el.querySelector("input:disabled") !== null;
}

/** Advance width of `text` in `el`'s font. Canvas metrics work for
 * hidden elements too, and the bitmap fonts' advances are whole
 * pixels. */
export function textWidth(text: string, el: Element): number {
  const ctx = (measure ??= document.createElement("canvas")).getContext("2d");
  if (!ctx) return 0;
  const cs = getComputedStyle(el);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return Math.round(ctx.measureText(text).width);
}
let measure: HTMLCanvasElement | undefined;

/** Where a centered title starts: floor((width - title) / 2), or
 * rounding the half pixel up (bevel button titles). */
export function centeredOffset(width: number, title: number,
                               roundUp = false): number {
  return Math.max(0, Math.floor((width - title + (roundUp ? 1 : 0)) / 2));
}

/** Center `el`'s single line of text on a whole pixel (text-align:
 * center would land odd differences on half pixels and blur the
 * bitmap glyphs). QuickDraw callers round the half pixel down, bevel
 * button titles round it up (`roundUp`). Re-centers when the element
 * resizes; call again after changing the text. */
export function centerText(el: HTMLElement, roundUp = false): void {
  const apply = () => {
    const cs = getComputedStyle(el);
    const inner = el.clientWidth - parseFloat(cs.paddingLeft || "0") -
      parseFloat(cs.paddingRight || "0");
    const adv = textWidth(el.textContent ?? "", el);
    el.style.textAlign = "left";
    el.style.textIndent = `${centeredOffset(inner, adv, roundUp)}px`;
  };
  if (!centered.has(el)) {
    let ro: ResizeObserver;
    const currentApply = () => {
      if (centered.get(el) === ro) apply();
    };
    ro = new ResizeObserver(currentApply);
    centered.set(el, ro);
    ro.observe(el);
    void installOsmium().catch(() => {}).finally(currentApply);
  }
  apply();
}
const centered = new WeakMap<HTMLElement, ResizeObserver>();

/** Stop re-centering `el` when it resizes: its owner is going away. */
export function stopCentering(el: HTMLElement): void {
  centered.get(el)?.disconnect();
  centered.delete(el);
}

// ---- push buttons -----------------------------------------------------

/** Room either side of a title when a button sizes itself. */
const TITLE_PAD = 12;
/** Narrowest push button (the standard OK/Cancel width). */
const MIN_BUTTON = 59;
/** A default button's ring adds this much on each side. */
const RING = 3;
/** How long Return or Escape shows a button pressed: 8 ticks. */
const FLASH_MS = 133;
/** KeyboardEvent.keyCode of a keydown an input method is handling. */
const IME_KEY_CODE = 229;

/** Size a push button and place its title where the Control Manager
 * draws it: floor((width - title) / 2) from the button's left, on a
 * whole pixel. `data-width` fixes the width (ring excluded); otherwise
 * the button fits its title. Call again after changing the title. */
export function fitButton(b: HTMLElement): void {
  const adv = textWidth(b.textContent ?? "", b);
  const ring = b.classList.contains("osm-default") ? RING : 0;
  const w = Number(b.dataset["width"]) ||
    Math.max(MIN_BUTTON, adv + 2 * TITLE_PAD);
  const border = 4 + ring; // the 9-slice's fixed end
  b.style.width = `${w + 2 * ring}px`;
  b.style.textAlign = "left";
  // The title's inset from the content box; negative when a caller
  // fixes a data-width narrower than the title, where padding cannot
  // go below zero: a negative text-indent finishes the shift.
  const inset = ring + centeredOffset(w, adv) - border;
  b.style.paddingLeft = `${Math.max(0, inset)}px`;
  b.style.paddingRight = "0";
  b.style.textIndent = inset < 0 ? `${inset}px` : "0";
}

/** Show `b` pressed for 8 ticks, then run `action` unless the button
 * was disabled meanwhile: the Dialog Manager's highlight for a button
 * pressed from the keyboard. (bindDialogKeys and alert.ts share it.) */
export function flashButton(b: HTMLButtonElement, action: () => void): void {
  b.classList.add("osm-pressed");
  setTimeout(() => {
    b.classList.remove("osm-pressed");
    if (!isDisabled(b)) action();
  }, FLASH_MS);
}

/** Enable or disable a checkbox, radio button, slider, edit text, push button or
 * pop-up, dimming its whole control: osmium.css reads :disabled on a
 * bare input.osm-edit and [aria-disabled="true"], or .osm-disabled on
 * the wrapper of the others (.osm-checkbox, .osm-radio, and a text
 * area's .osm-edit-area). A field's label is ordinary text; dim it
 * yourself. A button that dims while it has the keyboard keeps the
 * focus: it is marked aria-disabled (and ignored by trackPress,
 * mountPopup, bindDialogKeys and flashButton) until the focus leaves,
 * then disabled as usual, as the WAI-ARIA practices do for a control
 * that becomes unavailable. */
type ButtonEnableState = {
  disabled: boolean;
  listener: (() => void) | null;
  timer: ReturnType<typeof setTimeout> | null;
};
const buttonEnableState = new WeakMap<HTMLButtonElement, ButtonEnableState>();

function setButtonEnabled(btn: HTMLButtonElement, on: boolean): void {
  let found = buttonEnableState.get(btn);
  if (!found) {
    found = { disabled: false, listener: null, timer: null };
    buttonEnableState.set(btn, found);
  }
  const state = found;
  state.disabled = !on;
  const stop = () => {
    if (state.timer !== null) { clearTimeout(state.timer); state.timer = null; }
    if (state.listener) {
      btn.removeEventListener("focusout", state.listener);
      state.listener = null;
    }
  };
  if (on || document.activeElement !== btn) {
    stop();
    btn.disabled = !on;
    btn.removeAttribute("aria-disabled");
    return;
  }
  // Keep DOM focus while the reader is on it; presses and keys are
  // ignored through aria-disabled until focus leaves.
  btn.disabled = false;
  btn.setAttribute("aria-disabled", "true");
  if (state.listener) return;
  const listener = () => {
    if (state.timer !== null) clearTimeout(state.timer);
    // After the move: some browsers leave focus on <body> until Tab
    // finishes, and a true blur (the window losing focus) keeps focus
    // on the button.
    state.timer = setTimeout(() => {
      state.timer = null;
      if (!state.disabled || document.activeElement === btn) {
        if (!state.disabled) stop();
        return;
      }
      btn.disabled = true;
      btn.removeAttribute("aria-disabled");
      stop();
    }, 0);
  };
  state.listener = listener;
  btn.addEventListener("focusout", listener);
}

/** Disable the whole control, including a slider's labels and group.
 * A focused button stays focused until the reader leaves it. */
export function setEnabled(input: HTMLInputElement | HTMLTextAreaElement |
                            HTMLButtonElement, on: boolean): void {
  if (input instanceof HTMLButtonElement) {
    setButtonEnabled(input, on);
    return;
  }
  input.disabled = !on;
  const off = !on;
  input.closest(".osm-checkbox, .osm-radio, .osm-slider, .osm-edit-area")
    ?.classList.toggle("osm-disabled", off);
  input.closest(".osm-slider")
    ?.closest(".osm-slider-group")
    ?.classList.toggle("osm-disabled", off);
  // A slider's title is usually a <label for=...>, outside the
  // .osm-slider box; dim it with the control.
  const labels = (input as HTMLInputElement).labels;
  if (labels)
    for (const label of Array.from(labels))
      label.classList.toggle("osm-disabled", off);
}

/** Wire a push button: press tracking, title layout (now and once the
 * bitmap fonts are in), and `action`. */
export function pushButton(b: HTMLButtonElement, action: () => void): void {
  trackPress(b, action);
  fitButton(b);
  void installOsmium().catch(() => {}).finally(() => fitButton(b));
}

/** Change a push button's title, keeping its layout exact. */
export function setButtonTitle(b: HTMLElement, text: string): void {
  b.textContent = text;
  fitButton(b);
}

/** Return and Enter press `ok`, Escape (and Command-period) press
 * `cancel`, each flashing the button the way the Dialog Manager does.
 * ModalDialog's standard filter sees these keys before TextEdit does,
 * so they work while a single-line edit text (input.osm-edit) has the
 * keyboard, unless the field's own keydown handler calls
 * preventDefault (to save on Return, say). Other text fields, text
 * areas and menus keep their keys; focused buttons keep Return/Space
 * for their native activation (Escape and Command-period still press
 * Cancel on buttons and radios), and so does the Return that ends an
 * input method's composition. With several windows in one page, `active`
 * says whether the buttons' window is the one the keys are for. While
 * an alert is up (showAlert) the keys are the alert's, and these do
 * nothing. Returns a function that removes the key handling. */
/** The Dialog Manager key handling shared by bindDialogKeys and modal
 * dialogs: Return/Enter press `ok`, Escape and Command-period `cancel`,
 * with one-line edit text fields passing them on unless their own
 * handler prevented them. Does not check isModal(). */
export function handleDialogKey(e: KeyboardEvent,
                                ok: HTMLButtonElement | null,
                                cancel: HTMLButtonElement | null,
                                actions: { ok?: () => void;
                                           cancel?: () => void;
                                           active?: () => boolean }): void {
  if (e.defaultPrevented || e.repeat) return;
  // Safari reports the composition's last keydown as keyCode 229
  // with isComposing false.
  if (e.isComposing || e.keyCode === IME_KEY_CODE) return;
  const t = e.target as HTMLElement | null;
  const isOk = e.key === "Enter";
  const isCancel = e.key === "Escape" || (e.metaKey && e.key === ".");
  if (t?.closest(".osm-menu")) return;
  const field = t?.closest(
    "input:not([type=checkbox]):not([type=range]), textarea, " +
    "[contenteditable]");
  // A radio keeps Escape/Command-period for Cancel; other fields keep
  // their keys unless they are a one-line edit text.
  if (field && !field.matches("input.osm-edit") &&
      !(isCancel && field.matches("input[type=radio]"))) return;
  // Buttons keep Enter/Space for their native activation, but Escape
  // and Command-period still press Cancel when nothing else took them.
  if (t?.closest("button") && !isCancel) return;
  const b = isOk ? ok : isCancel ? cancel : null;
  const act = isOk ? actions.ok : actions.cancel;
  // Hidden buttons (display: none anywhere up the tree) have no boxes.
  if (!b || !act || isDisabled(b) || !b.isConnected ||
      b.getClientRects().length === 0) return;
  if (actions.active && !actions.active()) return;
  e.preventDefault();
  flashButton(b, act);
}

export function bindDialogKeys(ok: HTMLButtonElement | null,
                               cancel: HTMLButtonElement | null,
                               actions: { ok?: () => void;
                                          cancel?: () => void;
                                          active?: () => boolean }
                               ): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (isModal()) return;
    handleDialogKey(e, ok, cancel, actions);
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

// ---- pop-up menus -----------------------------------------------------

/** A menu's dividing line, among a pop-up's items or a menu bar menu's
 * entries. It can't be highlighted or chosen, but it has an index like
 * the items around it. */
export const MENU_SEPARATOR: unique symbol = Symbol("osm-menu-separator");
export type MenuSeparator = typeof MENU_SEPARATOR;

/** Menu item height. */
const ITEM_H = 16;
/** Separator height, its engraved line on rows 2 and 3 (Mac OS 8.0's
 * Apple menu). */
const SEPARATOR_H = 6;
/** Width of a pop-up's arrow section, which its menu doesn't cover. */
const ARROW_W = 21;
/** Item text inset plus room after it, for sizing the menu. */
const ITEM_PAD = 18 + 12 + 2; // inset, right margin, outline

/** Where entry `index` starts in a menu: the height of the entries
 * above it. */
export function entryTop(entries: readonly unknown[], index: number): number {
  let y = 0;
  for (let i = 0; i < Math.min(index, entries.length); i++)
    y += entries[i] === MENU_SEPARATOR ? SEPARATOR_H : ITEM_H;
  return y;
}

/** A separator's element in an open menu. */
export function menuSeparator(): HTMLElement {
  const li = part("li", "osm-menu-separator");
  li.setAttribute("role", "separator");
  return li;
}

/** Swallow the click that ends the current press: a press that only
 * dismissed a menu must do nothing else, or a label or checkbox under
 * it would act. */
export function swallowClick(): void {
  const eat = (ev: Event) => {
    // detail 0: a keyboard-activated click, not this press's.
    if ((ev as MouseEvent).detail === 0) { done(); return; }
    ev.stopPropagation();
    ev.preventDefault();
    done();
  };
  const done = () => {
    document.removeEventListener("click", eat, true);
    document.removeEventListener("pointerdown", done, true);
  };
  document.addEventListener("click", eat, true);
  // A press that never becomes a click mustn't eat the next one.
  setTimeout(() => document.addEventListener("pointerdown", done, true));
}

/** A pop-up menu item as an object: a `disabled` one is drawn dimmed,
 * and neither the pointer nor the keyboard (arrows, type-select) can
 * highlight or choose it. */
export interface PopupItem {
  readonly title: string;
  readonly disabled?: boolean;
}

export interface PopupOptions {
  /** The menu's items: titles, PopupItem objects, and MENU_SEPARATOR
   * for a dividing line. */
  items: readonly (string | PopupItem | MenuSeparator)[];
  /** The current item's index; never a separator's. A dimmed item can
   * be current: the button shows it and the menu checks it, and in a
   * menu opened by key the arrow keys step from it. */
  selected: number;
  onChange(index: number): void;
  label?: string;
}

export interface Popup {
  readonly selected: number;
  setItems(items: readonly (string | PopupItem | MenuSeparator)[],
           selected: number): void;
  setSelected(index: number): void;
  /** Close an open menu without choosing and end a press on the
   * button, keeping the current selection. Does nothing when no menu
   * is open or after destroy(). */
  close(): void;
  /** Close an open menu, end a press on the button, and remove every
   * listener, registration and attribute the pop-up made, so the
   * button can be mounted again. The button keeps its title; setItems
   * and setSelected throw afterwards. */
  destroy(): void;
}

let popupSeq = 0;

/** A pop-up menu's top edge: the current item over the button (`above`
 * is the height of the entries before it), moved down or up as needed
 * to keep the menu, `height` tall, and its 2px shadow on screen. */
export function menuTop(buttonTop: number, above: number, height: number,
                        viewportH: number): number {
  const top = buttonTop - above;
  return Math.min(Math.max(0, top), Math.max(0, viewportH - height - 2));
}

/** A pop-up button: shows the current item; its menu opens over the
 * button with the current item (checked) under the pointer. Menus
 * stay open after a click (Mac OS 8 "sticky" menus) or track a press
 * and choose on release. */
export function mountPopup(btn: HTMLButtonElement,
                           opts: PopupOptions): Popup {
  let items = [...opts.items];
  let selected = opts.selected;
  let menu: HTMLElement | null = null;
  let hi = -1;
  // Where the arrow keys and type-select start while nothing is
  // highlighted: the current item after opening by key (a dimmed one
  // can't be highlighted), else before the first item.
  let origin = -1;
  // Where the keyboard goes back to when the menu closes: the button
  // after keyboard use, otherwise whatever had it before (a pop-up
  // used with the mouse never takes the keyboard target).
  let returnFocus: HTMLElement | null = null;
  // Unregisters close from the alerts' menu closing (modal.ts).
  let unwatchModal: (() => void) | null = null;
  // The button's listeners, and the window's during a press on it,
  // removed by destroy().
  const listening = new AbortController();
  const signal = listening.signal;
  let destroyed = false;
  // Watches the page while a menu is open, to close it if the button
  // leaves the document or is disabled.
  let observeButton: MutationObserver | null = null;
  // Detaches the window listeners of a press on the button, so a menu
  // closed and reopened before the pointer is released cannot be
  // chosen by the old press.
  let endButtonPress: (() => void) | null = null;
  const previousLabel = btn.getAttribute("aria-label");
  const id = `osm-popup-${++popupSeq}`;
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");

  /** Entry `i`'s title; null for a separator or past the end. */
  const titleOf = (i: number): string | null => {
    const t = items[i];
    return typeof t === "string" ? t : typeof t === "object" ? t.title : null;
  };
  /** Whether entry `i` is an item that can be highlighted and chosen. */
  const choosable = (i: number): boolean => {
    const t = items[i];
    return typeof t === "string" || (typeof t === "object" && !t.disabled);
  };
  const render = () => {
    btn.textContent = titleOf(selected) ?? "";
    // An aria-label replaces a button's content in its name, so it
    // carries the current item too.
    if (opts.label)
      btn.setAttribute("aria-label", `${opts.label} ${btn.textContent}`);
  };
  render();

  function highlight(i: number): void {
    if (!menu) return;
    hi = choosable(i) ? i : -1;
    Array.from(menu.children).forEach((li, k) =>
      li.classList.toggle("osm-highlight", k === hi));
    if (hi >= 0) {
      menu.setAttribute("aria-activedescendant", `${id}-${hi}`);
      reveal(menu.children[hi]);
    } else {
      menu.removeAttribute("aria-activedescendant");
    }
  }

  /** Scroll a tall pop-up menu just enough to show `li`, clamped to
   * the menu's scroll range. */
  function reveal(li: Element | undefined): void {
    if (!menu || !(li instanceof HTMLElement)) return;
    const max = menu.scrollHeight - menu.clientHeight;
    if (max <= 0) return;
    const box = menu.getBoundingClientRect();
    const top = box.top + menu.clientTop;
    const bottom = top + menu.clientHeight;
    const row = li.getBoundingClientRect();
    let next = menu.scrollTop;
    if (row.top < top) next -= top - row.top;
    else if (row.bottom > bottom) next += row.bottom - bottom;
    else return;
    menu.scrollTop = Math.max(0, Math.min(max, next));
  }

  /** The entry under the pointer, separators included; -1 outside. */
  function itemAt(x: number, y: number): number {
    if (!menu || !inside(menu, x, y)) return -1;
    return Array.from(menu.children).findIndex((li) => inside(li, x, y));
  }

  /** The next item from `from` in direction `d`, skipping separators
   * and dimmed items; `from` itself when there's none. */
  function nextItem(from: number, d: 1 | -1): number {
    for (let i = from + d; i >= 0 && i < items.length; i += d)
      if (choosable(i)) return i;
    return from;
  }

  /** Place the open menu over its button, clamped to the viewport and
   * scrolling when it is taller than the space left. */
  function placeMenu(resetScroll: boolean): void {
    if (!menu) return;
    const vp = menuViewport();
    const r = btn.getBoundingClientRect();
    // The menu covers the text part of the button (outline to the
    // arrow's separator) and grows to fit its widest item, kept on
    // screen together with its 2px shadow.
    const widest = Math.max(0, ...items.map((_, i) => {
      const t = titleOf(i);
      return t === null ? 0 : textWidth(t, btn);
    }));
    const w = Math.max(Math.round(r.width) - ARROW_W, widest + ITEM_PAD);
    const h = entryTop(items, items.length) + 2;
    const above = entryTop(items, Math.max(0, selected));
    const top = menuTop(Math.round(r.top), above, h, vp.h);
    const left = clampMenuLeft(r.left, w, vp.w);
    const before = `${menu.style.left}|${menu.style.top}|` +
      `${menu.style.width}|${menu.style.maxHeight}|` +
      `${menu.style.overflowX}|${menu.style.overflowY}`;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.style.width = `${w}px`;
    const scrolls = fitMenuHeight(menu, top, vp.h);
    const after = `${menu.style.left}|${menu.style.top}|` +
      `${menu.style.width}|${menu.style.maxHeight}|` +
      `${menu.style.overflowX}|${menu.style.overflowY}`;
    if (scrolls && resetScroll) {
      // Taller than the screen: scroll so the current item still
      // sits over the button.
      menu.scrollTop = Math.max(0, above - (Math.round(r.top) - top));
    } else if (!resetScroll && before !== after && hi >= 0) {
      reveal(menu.children[hi]);
    }
  }

  function updateMenu(): void {
    if (!menu) return;
    if (!btn.isConnected) { close(); return; }
    const r = btn.getBoundingClientRect();
    const vp = menuViewport();
    if (r.right <= 0 || r.left >= vp.w || r.bottom <= 0 || r.top >= vp.h) {
      close();
      return;
    }
    placeMenu(false);
  }

  function onMenuScroll(e: Event): void {
    if (!menu) return;
    if (e.target instanceof Node && menu.contains(e.target)) return;
    updateMenu();
  }

  function open(byKey: boolean): void {
    if (menu || isDisabled(btn)) return;
    const active = document.activeElement;
    returnFocus = byKey ? btn
      : active instanceof HTMLElement && active !== document.body ? active
      : null;
    menu = part("ul", "osm-menu");
    menu.id = `${id}-menu`;
    menu.setAttribute("role", "listbox");
    menu.tabIndex = -1;
    if (opts.label) menu.setAttribute("aria-label", opts.label);
    items.forEach((item, i) => {
      if (item === MENU_SEPARATOR) {
        menu!.appendChild(menuSeparator());
        return;
      }
      const li = part("li", "osm-menu-item");
      li.id = `${id}-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      if (!choosable(i)) li.setAttribute("aria-disabled", "true");
      const title = titleOf(i) ?? "";
      li.textContent = title;
      // The current item's check mark is generated content; name it
      // explicitly so it doesn't read as "check mark Title".
      li.setAttribute("aria-label", title);
      menu!.appendChild(li);
    });
    (btn.closest(".osm-modal-dialog") ?? document.body).appendChild(menu);
    placeMenu(true);
    btn.classList.add("osm-pressed");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-controls", menu.id);
    origin = byKey ? selected : -1;
    highlight(origin);
    // The menu takes the keyboard however it opened, so Escape closes
    // the menu rather than reaching the window.
    menu.focus({ preventScroll: true });
    menu.addEventListener("keydown", onMenuKey);
    menu.addEventListener("pointermove", (e) =>
      highlight(itemAt(e.clientX, e.clientY)));
    // A click inside the open menu chooses; the release of the press
    // that opened it is the button's to handle. Presses stay with the
    // menu (the page underneath must not start a drag).
    let pressed = false;
    menu.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (e.button === 0) { pressed = true; e.preventDefault(); }
    });
    menu.addEventListener("pointerup", (e) => {
      const i = itemAt(e.clientX, e.clientY);
      if (pressed && i >= 0) choose(i);
      pressed = false;
    });
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("scroll", onMenuScroll, true);
    window.addEventListener("resize", updateMenu);
    window.addEventListener("blur", close);
    unwatchModal = closeWhenModal(close);
    observeButton = new MutationObserver(() => {
      if (!btn.isConnected || isDisabled(btn)) close();
    });
    observeButton.observe(document.body, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ["disabled"],
    });
  }

  function close(): void {
    if (!menu) return;
    endButtonPress?.();
    unwatchModal?.();
    unwatchModal = null;
    observeButton?.disconnect();
    observeButton = null;
    const hadFocus = menu.contains(document.activeElement);
    menu.remove();
    menu = null;
    hi = -1;
    btn.classList.remove("osm-pressed");
    btn.setAttribute("aria-expanded", "false");
    btn.removeAttribute("aria-controls");
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("scroll", onMenuScroll, true);
    window.removeEventListener("resize", updateMenu);
    window.removeEventListener("blur", close);
    if (hadFocus) {
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur();
    }
    returnFocus = null;
  }

  function choose(i: number): void {
    const m = menu;
    if (!m || !choosable(i)) return;
    // One blink of the chosen item, then the menu goes away.
    m.querySelectorAll(".osm-menu-item").forEach((li) =>
      li.classList.remove("osm-highlight"));
    setTimeout(() => { if (menu === m) highlight(i); }, 50);
    setTimeout(() => {
      if (menu !== m) return;
      close();
      if (i !== selected) {
        selected = i;
        render();
        opts.onChange(i);
      }
    }, 100);
  }

  // A press outside dismisses the menu and does nothing else: its
  // click is swallowed too, or a label or checkbox under it would act.
  function onOutside(e: PointerEvent): void {
    if (menu && !menu.isConnected) { close(); return; }
    if (menu && !menu.contains(e.target as Node) && e.target !== btn &&
        !btn.contains(e.target as Node)) {
      e.stopPropagation();
      e.preventDefault();
      close();
      swallowClick();
    }
  }

  /** The item the arrow key in direction `d` goes to; the first one
   * when nothing is highlighted and there's none that way from origin. */
  function step(d: 1 | -1): number {
    if (hi >= 0) return nextItem(hi, d);
    const i = origin >= 0 ? nextItem(origin, d) : -1;
    return choosable(i) ? i : nextItem(-1, 1);
  }

  function onMenuKey(e: KeyboardEvent): void {
    const n = items.length;
    if (e.key === "ArrowDown") highlight(step(1));
    else if (e.key === "ArrowUp") highlight(step(-1));
    else if (e.key === "Home") highlight(nextItem(-1, 1));
    else if (e.key === "End") highlight(nextItem(n, -1));
    else if (e.key === "Enter" || e.key === " ") {
      if (hi >= 0 && !e.repeat) choose(hi);
    } else if (e.key === "Escape" || e.key === "Tab") close();
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const k = e.key.toLowerCase();
      const from = (hi >= 0 ? hi : origin) + 1;
      for (let d = 0; d < n; d++) {
        const i = (from + d) % n;
        if (choosable(i) && titleOf(i)!.toLowerCase().startsWith(k)) {
          highlight(i);
          break;
        }
      }
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  btn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || isDisabled(btn)) return;
    e.preventDefault();
    if (menu) { close(); return; }
    open(false);
    const x0 = e.clientX, y0 = e.clientY;
    const detach = () => {
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      window.removeEventListener("pointermove", move, true);
      if (endButtonPress === detach) endButtonPress = null;
    };
    // Press-drag-release chooses; a plain click leaves the menu open.
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      detach();
      if (ev.type === "pointercancel") return;
      const i = itemAt(ev.clientX, ev.clientY);
      const moved = Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 3;
      // A drag that ends on a separator or a dimmed item chooses
      // nothing.
      if (i >= 0 && moved) {
        if (choosable(i)) choose(i); else close();
      } else if (moved && !inside(btn, ev.clientX, ev.clientY) &&
               !(menu && inside(menu, ev.clientX, ev.clientY))) close();
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId)
        highlight(itemAt(ev.clientX, ev.clientY));
    };
    endButtonPress = detach;
    const capture = { capture: true, signal };
    window.addEventListener("pointerup", up, capture);
    window.addEventListener("pointercancel", up, capture);
    window.addEventListener("pointermove", move, capture);
  }, { signal });
  btn.addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp", " ", "Enter"].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) open(true);
    }
  }, { signal });
  btn.addEventListener("click", (e) => {
    if (e.detail === 0 && !menu) open(true); // assistive tech
  }, { signal });

  const alive = () => {
    if (destroyed) throw new Error("this pop-up was destroyed");
  };

  return {
    get selected() { return selected; },
    setItems(next, sel) {
      alive();
      close();
      items = [...next];
      selected = sel;
      render();
    },
    setSelected(i) {
      alive();
      close();
      selected = i;
      render();
    },
    close,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      close();
      listening.abort();
      btn.removeAttribute("aria-haspopup");
      btn.removeAttribute("aria-expanded");
      if (opts.label) {
        if (previousLabel === null) btn.removeAttribute("aria-label");
        else btn.setAttribute("aria-label", previousLabel);
      }
    },
  };
}

// ---- scroll bars ------------------------------------------------------

/** Arrow length, separator included (the thumb overlaps the separator
 * at either end of its travel). */
const ARROW_LEN = 16;
/** Thumb bitmap length, both black lines included. */
const THUMB_LEN = 17;
/** Delay before a held arrow or track press starts repeating, and the
 * repeat period. */
const REPEAT_DELAY_MS = 250;
const REPEAT_MS = 50;

/** Which way a scroll bar runs: down the right edge of what it scrolls,
 * or along the bottom. */
export type ScrollAxis = "vertical" | "horizontal";

export interface Scrollbar {
  /** Re-read the view's extent (call after content changes size). */
  update(): void;
  /** Take the bar out of the host and stop following the view: its
   * resize observer and scroll listener go, which otherwise keep the
   * view and host alive while either is. */
  destroy(): void;
}

/** Where the thumb starts (its black leading line) for a scroll
 * fraction, in a bar `len` long: from the first arrow's separator to
 * the second's. */
export function thumbStart(len: number, frac: number): number {
  const travel = len - 2 * ARROW_LEN - THUMB_LEN + 2;
  return ARROW_LEN - 1 + Math.round(Math.min(1, Math.max(0, frac)) * travel);
}

/** A scroll bar's view of its axis: the view's scroll range and
 * position, and where the bar, the thumb and the pointer are along it. */
interface AxisOps {
  max(): number;
  pos(): number;
  scrollTo(p: number): void;
  /** The view's visible extent, a page. */
  page(): number;
  length(): number;
  /** A pointer position along the bar, from its start. */
  along(x: number, y: number): number;
  thumb(): number;
  placeThumb(t: number): void;
}

function axisOps(axis: ScrollAxis, view: HTMLElement, bar: HTMLElement,
                 thumb: HTMLElement): AxisOps {
  if (axis === "vertical") {
    return {
      max: () => view.scrollHeight - view.clientHeight,
      pos: () => view.scrollTop,
      scrollTo: (p) => { view.scrollTop = p; },
      page: () => view.clientHeight,
      length: () => bar.offsetHeight,
      along: (_x, y) => y - bar.getBoundingClientRect().top,
      thumb: () => thumb.offsetTop,
      placeThumb: (t) => { thumb.style.top = `${t}px`; },
    };
  }
  return {
    max: () => view.scrollWidth - view.clientWidth,
    pos: () => view.scrollLeft,
    scrollTo: (p) => { view.scrollLeft = p; },
    page: () => view.clientWidth,
    length: () => bar.offsetWidth,
    along: (x) => x - bar.getBoundingClientRect().left,
    thumb: () => thumb.offsetLeft,
    placeThumb: (t) => { thumb.style.left = `${t}px`; },
  };
}

/** Give `view` (a scrolling child of `host`) an Osmium scroll bar,
 * overlapping `host`'s 1px edge: on its right edge, or with
 * "horizontal" along its bottom. `step` is the arrow step, or a
 * function read at each step (a line height that changes with the
 * font, say). The view keeps native wheel and keyboard scrolling. */
export function attachScrollbar(host: HTMLElement, view: HTMLElement,
                                step: number | (() => number),
                                axis: ScrollAxis = "vertical"): Scrollbar {
  const vertical = axis === "vertical";
  const lineOf = typeof step === "number" ? () => step : step;
  const bar = part("div", vertical ? "osm-scrollbar" : "osm-hscrollbar");
  bar.setAttribute("aria-hidden", "true"); // the view scrolls natively
  const back = part("div", vertical ? "osm-sb-up" : "osm-sb-left");
  const forward = part("div", vertical ? "osm-sb-down" : "osm-sb-right");
  const thumb = part("div", "osm-sb-thumb");
  bar.append(thumb, back, forward);
  host.appendChild(bar);
  host.classList.add(vertical ? "osm-has-scrollbar" : "osm-has-hscrollbar");

  const ax = axisOps(axis, view, bar, thumb);
  let dragging = false;
  /** Ends the arrow or track press repeating now, if one is. */
  let endPress: (() => void) | null = null;

  function update(): void {
    const m = ax.max();
    const len = ax.length();
    bar.classList.toggle("osm-sb-off", m <= 0);
    thumb.style.display = len < 2 * ARROW_LEN + THUMB_LEN ? "none" : "";
    if (!dragging && m > 0) ax.placeThumb(thumbStart(len, ax.pos() / m));
  }

  /** Run `step` now and then repeatedly while the press lasts and
   * `still()` holds for the pointer's current position. */
  function repeat(el: HTMLElement, e: PointerEvent,
                  step: (x: number, y: number) => void,
                  still: (x: number, y: number) => boolean): void {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    let x = e.clientX, y = e.clientY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const tick = () => {
      if (!active) return;
      if (!el.isConnected) { stop(); return; }
      if (still(x, y)) step(x, y);
      if (active) timer = setTimeout(tick, REPEAT_MS);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      x = ev.clientX; y = ev.clientY;
    };
    const end = (ev: Event) => {
      const pe = ev as PointerEvent;
      if (pe.pointerId !== undefined && pe.pointerId !== e.pointerId)
        return;
      stop();
    };
    const stop = () => {
      active = false;
      clearTimeout(timer);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      el.removeEventListener("lostpointercapture", end);
      el.classList.remove("osm-pressed");
      if (endPress === stop) endPress = null;
    };
    endPress?.();
    endPress = stop;
    step(x, y);
    if (active) timer = setTimeout(tick, REPEAT_DELAY_MS);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
  }

  for (const [arrow, dir] of [[back, -1], [forward, 1]] as const) {
    arrow.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || ax.max() <= 0) return;
      arrow.classList.add("osm-pressed");
      repeat(arrow, e, () => ax.scrollTo(ax.pos() + dir * lineOf()),
             (x, y) => {
               const over = inside(arrow, x, y);
               arrow.classList.toggle("osm-pressed", over);
               return over;
             });
    });
  }

  // Track: page in the direction the press started, only while the
  // pointer stays on that side of the current thumb. The direction is
  // fixed at pointerdown so a moving thumb doesn't turn the repeat
  // around, but when the thumb reaches or passes the pointer the press
  // stops, and it resumes only if the pointer moves to that side of the
  // thumb again. Leaving the track or moving over its arrows also stops.
  bar.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target !== bar || ax.max() <= 0) return;
    const line = lineOf();
    const page = Math.max(line, ax.page() - line);
    const p = ax.along(e.clientX, e.clientY);
    const t = ax.thumb();
    const dir = p < t ? -1 : p > t + THUMB_LEN ? 1 : 0;
    if (!dir) return;
    repeat(bar, e, () => { ax.scrollTo(ax.pos() + dir * page); },
      (x, y) => {
        if (!inside(bar, x, y) || inside(back, x, y) ||
            inside(forward, x, y)) return false;
        const at = ax.thumb(), along = ax.along(x, y);
        return dir < 0 ? along < at : along > at + THUMB_LEN;
      });
  });

  // Thumb: drag, scrolling live.
  thumb.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    thumb.setPointerCapture?.(e.pointerId);
    dragging = true;
    thumb.classList.add("osm-pressed");
    const grab = ax.along(e.clientX, e.clientY) - ax.thumb();
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (!thumb.isConnected) { end(ev); return; }
      const t0 = ARROW_LEN - 1;
      const t1 = thumbStart(ax.length(), 1);
      const t = Math.min(t1, Math.max(t0,
        Math.round(ax.along(ev.clientX, ev.clientY) - grab)));
      ax.placeThumb(t);
      ax.scrollTo(t1 > t0 ? (t - t0) / (t1 - t0) * ax.max() : 0);
    };
    const end = (ev?: Event) => {
      const pe = ev as PointerEvent | undefined;
      if (pe?.pointerId !== undefined && pe.pointerId !== e.pointerId) return;
      dragging = false;
      thumb.classList.remove("osm-pressed");
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", end);
      thumb.removeEventListener("pointercancel", end);
      thumb.removeEventListener("lostpointercapture", end);
      update();
    };
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", end);
    thumb.addEventListener("pointercancel", end);
    thumb.addEventListener("lostpointercapture", end);
  });

  // Wheel and trackpad scrolling over the bar scroll the view, as a
  // native scroll bar would; a plain wheel over a horizontal bar
  // scrolls sideways.
  bar.addEventListener("wheel", (e) => {
    const d = vertical ? e.deltaY : e.deltaX || e.deltaY;
    ax.scrollTo(ax.pos() + d * (e.deltaMode === 1 ? lineOf()
      : e.deltaMode === 2 ? ax.page() : 1));
    e.preventDefault();
  }, { passive: false });
  view.addEventListener("scroll", update, { passive: true });
  const ro = new ResizeObserver(update);
  ro.observe(view);
  ro.observe(host);
  update();
  return {
    update,
    destroy() {
      // The bar leaves the page, so no pointerup would end a press.
      endPress?.();
      ro.disconnect();
      view.removeEventListener("scroll", update);
      bar.remove();
      host.classList.remove(vertical ? "osm-has-scrollbar"
                                     : "osm-has-hscrollbar");
    },
  };
}

// ---- list boxes -------------------------------------------------------

export interface ListOptions {
  /** Row pitch in pixels (the arrow step). */
  rowHeight: number;
  label: string;
  onSelect?(index: number): void;
  /** Double-click on a row, or Return from the keyboard. */
  onOpen?(index: number): void;
  /** Its scroll bars; vertical only by default. */
  scrollbars?: ListScrollbars;
  /** Column headers above the list (.osm-colheads), kept scrolled
   * sideways with its rows. */
  header?: HTMLElement;
}

/** Which scroll bars a list box has. */
export type ListScrollbars =
  | "vertical"
  /** A horizontal one along the bottom too. The rows scroll sideways
   * once they are wider than the list, so give them a min-width (a list
   * view's column total, say). */
  | "both";

/** Where a list's scroll position lands when its rows are replaced. */
export type ListScroll =
  /** Back to the first row (new contents), then to the kept selection. */
  | "top"
  /** Where it was (a refresh of the same rows mustn't jump under the
   * reader, even to show the kept selection). */
  | "keep";

export interface SetRowsOptions {
  /** Row to select afterwards, without reporting it; -1 clears. */
  keep?: number;
  scroll?: ListScroll;
}

export interface OsmiumList {
  readonly element: HTMLElement;
  readonly selected: number;
  readonly rows: readonly HTMLElement[];
  /** Replace the rows; the selection moves to `keep` (or clears). */
  setRows(rows: HTMLElement[], opts?: SetRowsOptions): void;
  select(index: number, notify?: boolean): void;
  /** Placeholder line shown centered when there are no rows. */
  setEmpty(text: string): void;
  /** Take the list out of `host`: destroy its scroll bars, stop
   * observing and listening, and remove what mounting added to the
   * host. The other methods throw afterwards. */
  destroy(): void;
}

let listSeq = 0;
/** Movement that turns a touch press into a scroll, not a selection. */
const TOUCH_SLOP = 6;
/** A touch this soon after the list last scrolled, with the scroll
 * before that as recent, lands on a list still coasting from a flick:
 * it stops the scroll, as in native lists, rather than choosing a row
 * the reader couldn't aim at. */
const SCROLL_SETTLE_MS = 100;

/** A single-selection list box in `host` (styled .osm-list): rows are
 * options; with a mouse the selection follows the pointer while it's
 * down (List Manager behavior) and is reported on release; a touch
 * selects on a tap and leaves swipes to scrolling. Arrow keys,
 * Home/End, Page keys and typing a name's first letters move it;
 * Return opens the selected row when `onOpen` is given. */
export function mountList(host: HTMLElement, opts: ListOptions): OsmiumList {
  const id = `osm-list-${++listSeq}`;
  host.classList.add("osm-list");
  host.setAttribute("role", "listbox");
  host.setAttribute("aria-label", opts.label);
  host.tabIndex = 0;
  const view = part("div", "osm-list-view");
  // The listbox is the keyboard target; its scroller must not become a
  // second tab stop (Chromium and Firefox focus bare scrollers), and a
  // click that focuses it hands focus straight back.
  view.tabIndex = -1;
  view.addEventListener("focus", () => host.focus({ preventScroll: true }));
  host.appendChild(view);
  const sb = attachScrollbar(host, view, opts.rowHeight);
  const hsb = opts.scrollbars === "both"
    ? attachScrollbar(host, view, opts.rowHeight, "horizontal") : null;
  const header = opts.header;
  if (header) {
    view.addEventListener("scroll", () => {
      header.scrollLeft = view.scrollLeft;
    }, { passive: true });
  }
  const empty = part("div", "osm-list-empty");
  // The host's listeners, removed by destroy() (the view's go with it).
  const listening = new AbortController();
  let destroyed = false;
  let rows: HTMLElement[] = [];
  let sel = -1;
  let typed = "";
  let typedAt = 0;
  // When the view last scrolled as part of a run of scrolls: a coasting
  // flick scrolls every frame, while a jump of our own (reveal, setRows,
  // a scroll bar step) is a single scroll that mustn't eat the next tap.
  let coastingAt = -Infinity;
  let scrolledAt = -Infinity;
  view.addEventListener("scroll", () => {
    const now = performance.now();
    if (now - scrolledAt < SCROLL_SETTLE_MS) coastingAt = now;
    scrolledAt = now;
  }, { passive: true });

  function reveal(i: number): void {
    const r = rows[i];
    if (!r) return;
    if (r.offsetTop < view.scrollTop) view.scrollTop = r.offsetTop;
    else if (r.offsetTop + r.offsetHeight > view.scrollTop + view.clientHeight)
      view.scrollTop = r.offsetTop + r.offsetHeight - view.clientHeight;
  }

  function select(i: number, notify = true, show = true): void {
    const next = rows[i] ? i : -1;
    if (next === sel) return;
    rows[sel]?.classList.remove("osm-selected");
    rows[sel]?.setAttribute("aria-selected", "false");
    sel = next;
    const r = rows[sel];
    if (r) {
      r.classList.add("osm-selected");
      r.setAttribute("aria-selected", "true");
      host.setAttribute("aria-activedescendant", r.id);
      if (show) reveal(sel);
    } else host.removeAttribute("aria-activedescendant");
    if (notify) opts.onSelect?.(sel);
  }

  const rowAt = (y: number): number => {
    const r = view.getBoundingClientRect();
    return Math.floor((y - r.top + view.scrollTop) / opts.rowHeight);
  };

  view.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.pointerType !== "mouse") {
      // Touch and pen: a tap selects; anything that moves is a scroll
      // (the browser's pan cancels the pointer), and a tap on a list
      // still coasting only stops it. Mouse presses always select, as a
      // click does on a Mac list that is still scrolling.
      if (performance.now() - coastingAt < SCROLL_SETTLE_MS) return;
      const x0 = e.clientX, y0 = e.clientY;
      view.setPointerCapture(e.pointerId);
      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        view.removeEventListener("pointerup", up);
        view.removeEventListener("pointercancel", up);
        if (ev.type === "pointercancel" ||
            Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > TOUCH_SLOP)
          return;
        const i = rowAt(ev.clientY);
        if (i >= rows.length) return;
        host.focus({ preventScroll: true }); // keys follow (hybrid devices)
        select(i);
      };
      view.addEventListener("pointerup", up);
      view.addEventListener("pointercancel", up);
      return;
    }
    host.focus({ preventScroll: true });
    const before = sel;
    const i = rowAt(e.clientY);
    if (i < rows.length) select(i, false);
    view.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const k = Math.min(rows.length - 1, Math.max(0, rowAt(ev.clientY)));
      if (rows.length && k !== sel) select(k, false);
    };
    // One report per press, however many rows the drag crossed.
    const end = () => {
      view.removeEventListener("pointermove", move);
      view.removeEventListener("pointerup", end);
      view.removeEventListener("pointercancel", end);
      if (sel !== before) opts.onSelect?.(sel);
    };
    view.addEventListener("pointermove", move);
    view.addEventListener("pointerup", end);
    view.addEventListener("pointercancel", end);
  });
  view.addEventListener("dblclick", (e) => {
    const i = rowAt(e.clientY);
    if (i === sel && rows[i]) opts.onOpen?.(i);
  });

  host.addEventListener("keydown", (e) => {
    // A nested control in a row keeps its own keys (arrows, Return,
    // Space and the rest), and a key already handled is left alone.
    if (e.defaultPrevented || e.target !== host) return;
    // Safari reports a composition's last keydown as keyCode 229.
    if (e.isComposing || e.keyCode === IME_KEY_CODE) return;
    if (e.metaKey || e.ctrlKey || e.altKey || !rows.length) return;
    if (e.key === "Enter") {
      if (!opts.onOpen || e.repeat || sel < 0 || !rows[sel]) return;
      e.preventDefault();
      opts.onOpen(sel);
      return;
    }
    const page = Math.max(1, Math.floor(view.clientHeight / opts.rowHeight) - 1);
    const last = rows.length - 1;
    let i: number | null = null;
    if (e.key === "ArrowDown") i = sel < 0 ? 0 : Math.min(last, sel + 1);
    else if (e.key === "ArrowUp") i = sel < 0 ? last : Math.max(0, sel - 1);
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = last;
    else if (e.key === "PageDown") i = Math.min(last, Math.max(0, sel) + page);
    else if (e.key === "PageUp") i = Math.max(0, sel - page);
    else if (e.key.length === 1) {
      const now = Date.now();
      typed = (now - typedAt < 1000 ? typed : "") + e.key.toLowerCase();
      typedAt = now;
      const k = rows.findIndex((r) =>
        (r.dataset["name"] ?? r.textContent ?? "").toLowerCase()
          .startsWith(typed));
      if (k >= 0) i = k;
    }
    if (i === null) return;
    e.preventDefault();
    select(i);
  }, { signal: listening.signal });

  const alive = () => {
    if (destroyed) throw new Error("this list was destroyed");
  };

  return {
    element: host,
    get selected() { return sel; },
    get rows() { return rows; },
    setRows(next, { keep = -1, scroll = "top" } = {}) {
      alive();
      const top = view.scrollTop;
      const active = document.activeElement;
      const hadFocus = active instanceof Node && view.contains(active);
      view.textContent = "";
      rows = next;
      sel = -1;
      host.removeAttribute("aria-activedescendant");
      rows.forEach((r, i) => {
        r.classList.add("osm-row");
        r.id = `${id}-${i}`;
        r.setAttribute("role", "option");
        r.setAttribute("aria-selected", "false");
        r.style.height = `${opts.rowHeight}px`;
        view.appendChild(r);
      });
      if (!rows.length && empty.textContent) view.appendChild(empty);
      view.scrollTop = scroll === "keep" ? top : 0;
      select(keep, false, scroll === "top");
      sb.update();
      hsb?.update();
      // Reattaching rows loses focus inside them; a kept row's control
      // gets it back, and one that left hands focus to the list.
      if (hadFocus && !view.contains(document.activeElement)) {
        if (active instanceof HTMLElement && active.isConnected &&
            view.contains(active))
          active.focus({ preventScroll: true });
        else host.focus({ preventScroll: true });
      }
    },
    select: (i, notify) => { alive(); select(i, notify); },
    setEmpty(text) {
      alive();
      empty.textContent = text;
      if (!rows.length) {
        view.textContent = "";
        if (text) view.appendChild(empty);
      }
      if (text) centerText(empty);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      listening.abort();
      sb.destroy();
      hsb?.destroy();
      stopCentering(empty);
      view.remove();
      host.classList.remove("osm-list");
      for (const name of ["role", "aria-label", "aria-activedescendant",
                          "tabindex"]) host.removeAttribute(name);
    },
  };
}
