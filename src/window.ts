// A Mac OS 8 document window around an element: titlebar with close /
// zoom / collapse boxes, centered title, pinstripes, optional grow box,
// active/inactive states. Looks come from osmium.css; this module
// builds the chrome, keeps the title centered the way the Window
// Manager does, and tracks box presses like the Control Manager (the
// box highlights while the mouse is down over it; releasing outside
// cancels). What a box *does* is the host's business — see the
// callbacks — because only the native shell can close or move a window.
import { trackPress } from "./controls.js";
import { installOsmium } from "./install.js";
import { MODAL_CHANGE, isModal } from "./modal.js";

/** What kind of window to draw. "document" is the standard window;
 * "utility" is a small floating palette (Mac OS 8 HIG Chapter 5,
 * Figure 5-4): its top drag region is crosshatched instead of
 * pinstriped. Drawn from the guidelines, not measured from Mac OS 8. */
export type WindowKind = "document" | "utility";

/** What makes a window active (drawn with its boxes and stripes). */
export type Activation =
  /** The page's focus: one window per page, as the native host has it. */
  | "page"
  /** The caller, through setActive (several windows in one page). */
  | "manual";

export interface WindowOptions {
  title: string;
  /** Defaults to "document". */
  kind?: WindowKind;
  /** Defaults to "page". */
  activation?: Activation;
  /** Each box is drawn only when its handler is given. */
  onClose?: () => void;
  onZoom?: () => void;
  onCollapse?: () => void;
  /** pointerdown on the grow box; omit for a fixed-size window. */
  onGrow?: (e: PointerEvent) => void;
  /** Keyboard resize from the focused grow box: arrow keys pass the
   * width and height change (1px, or 10px with Shift); positive widens
   * and heightens. Clamp the result yourself. Without it the grow box
   * stays out of the tab order. */
  onResize?: (dw: number, dh: number) => void;
  /** pointerdown on the titlebar outside the boxes. */
  onDrag?: (e: PointerEvent) => void;
}

export interface OsmiumWindow {
  readonly element: HTMLElement;
  readonly content: HTMLElement;
  /** Whether the window is drawn active (what setActive last set, or
   * what "page" activation decided). A Window menu uses it to check
   * the front window. Provided by mountWindow; optional so objects
   * built to the older interface still type-check. */
  readonly active?: boolean;
  setTitle(text: string): void;
  setShaded(on: boolean): void;
  /** Draw the window active or inactive (with "manual" activation).
   * Deactivating hides a focused edit text's caret and ring but leaves
   * it the DOM focus: blur it, or typing still reaches it. */
  setActive(on: boolean): void;
  /** Stop following the page: disconnect the title's resize observer
   * and remove the focus, blur and modal-change listeners of "page"
   * activation, so windows can be mounted and destroyed again and again
   * without leaks. The chrome stays and the methods still draw, but the
   * boxes, titlebar and grow box no longer call their handlers; take
   * the element out of the page yourself, and mount the next window on
   * a fresh element. */
  destroy(): void;
}

/** Where the Window Manager starts a title: centered on the whole
 * window, rounding left, whatever boxes sit on either side. */
export function titleLeft(windowWidth: number, titleWidth: number): number {
  return Math.floor((windowWidth - titleWidth) / 2);
}

/** The title region kept clear of the boxes: 4px after the close box
 * (which ends at 17) on the left, and 4px before the zoom box's slot
 * (or the collapse box) on the right. The pinstripe geometry in
 * osmium.css uses the same edges. */
const TITLE_LEFT = 21;
const TITLE_RIGHT = 37;
const TITLE_RIGHT_NO_ZOOM = 21;

export interface TitleLayout {
  /** Left edge (--osm-title-x). */
  readonly x: number;
  /** Drawn width (--osm-title-w). */
  readonly width: number;
  /** The title's max-width, or null when the whole title fits. */
  readonly maxWidth: number | null;
}

/** Place a title of `titleWidth` in a window `windowWidth` wide.
 * A title that fits keeps the Window Manager's whole-window centering;
 * one that would run under a box or (no zoom box) out of the frame is
 * moved inside the region between the boxes and cut to its width (the
 * stylesheet draws the ellipsis). An empty title gives width 0. */
export function titleLayout(windowWidth: number, titleWidth: number,
                            zoom: boolean): TitleLayout {
  if (titleWidth === 0)
    return { x: titleLeft(windowWidth, 0), width: 0, maxWidth: null };
  const maxRight = Math.max(TITLE_LEFT,
    windowWidth - (zoom ? TITLE_RIGHT : TITLE_RIGHT_NO_ZOOM));
  const width = Math.min(titleWidth, Math.max(0, maxRight - TITLE_LEFT));
  const x = Math.max(TITLE_LEFT,
    Math.min(titleLeft(windowWidth, titleWidth), maxRight - width));
  return {
    x, width,
    maxWidth: titleWidth > width ? width : null,
  };
}

function part(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

/** Turn `el` into an Osmium window. Its `.osm-content` child (created
 * around the existing children if missing) becomes the content area. */
export function mountWindow(el: HTMLElement,
                            opts: WindowOptions): OsmiumWindow {
  el.classList.add("osm-window");
  if (opts.kind === "utility") el.classList.add("osm-utility");
  let content = el.querySelector<HTMLElement>(":scope > .osm-content");
  if (!content) {
    content = part("div", "osm-content");
    content.append(...Array.from(el.childNodes));
    el.append(content);
  }

  const bar = part("div", "osm-titlebar");
  const title = part("span", "osm-title");
  title.textContent = opts.title;
  const chrome: HTMLElement[] = [
    bar, part("div", "osm-stripes osm-stripes-l"), title,
    part("div", "osm-stripes osm-stripes-r"),
  ];
  let destroyed = false; // see destroy(): the chrome stops acting
  const boxes: [string, string, (() => void) | undefined][] = [
    ["osm-close", "Close", opts.onClose],
    ["osm-zoom", "Zoom", opts.onZoom],
    ["osm-collapse", "Collapse", opts.onCollapse],
  ];
  for (const [cls, label, action] of boxes) {
    if (!action) continue;
    const box = part("button", `osm-box ${cls}`);
    box.setAttribute("type", "button");
    box.setAttribute("aria-label", label);
    // Mac OS 8 boxes took no keyboard focus; Osmium leaves these native
    // buttons in the tab order so the keyboard can reach them.
    trackPress(box, () => { if (!destroyed) action(); });
    chrome.push(box);
  }
  el.classList.toggle("osm-no-zoom", !opts.onZoom);
  el.prepend(...chrome);

  const { onDrag, onGrow, onResize } = opts;
  if (onDrag) {
    bar.addEventListener("pointerdown", (e) => {
      if (e.button === 0 && !destroyed) onDrag(e);
    });
  }
  if (onGrow) {
    const grow = part("div", "osm-grow");
    grow.setAttribute("role", "separator");
    grow.setAttribute("aria-label", "Resize window");
    grow.addEventListener("pointerdown", (e) => {
      if (e.button === 0 && !destroyed) onGrow(e);
    });
    if (onResize) {
      grow.tabIndex = 0;
      grow.addEventListener("keydown", (e) => {
        if (destroyed || e.altKey || e.ctrlKey || e.metaKey) return;
        const step = e.shiftKey ? 10 : 1;
        let dw = 0, dh = 0;
        if (e.key === "ArrowLeft") dw = -step;
        else if (e.key === "ArrowRight") dw = step;
        else if (e.key === "ArrowUp") dh = -step;
        else if (e.key === "ArrowDown") dh = step;
        else return;
        e.preventDefault();
        onResize(dw, dh);
      });
    }
    el.append(grow);
  }

  // Title position and the stripes' parting both need the measured
  // string width, which is only right once the bitmap fonts are in.
  const layout = () => {
    // Measure the whole title, not a previous truncation of it.
    title.style.removeProperty("max-width");
    const natural = Math.round(title.getBoundingClientRect().width);
    const placed = titleLayout(el.offsetWidth, natural,
                               !el.classList.contains("osm-no-zoom"));
    el.classList.toggle("osm-title-empty", natural === 0);
    if (placed.maxWidth === null) title.style.removeProperty("max-width");
    else title.style.maxWidth = `${placed.maxWidth}px`;
    el.style.setProperty("--osm-title-x", `${placed.x}px`);
    el.style.setProperty("--osm-title-w", `${placed.width}px`);
  };
  const resize = new ResizeObserver(layout);
  resize.observe(el);
  installOsmium()
    .catch((err: unknown) => {
      console.error("Osmium fonts unavailable; using fallbacks", err);
    })
    .finally(() => { if (!destroyed) layout(); });

  let active = true;
  const setActive = (on: boolean) => {
    active = on;
    el.classList.toggle("osm-inactive", !on);
  };
  // An inline height (a grow in a browser tab, say) would beat the
  // shaded height: park it while the window is folded.
  let parkedH = "";
  const setShaded = (on: boolean) => {
    if (on === el.classList.contains("osm-shaded")) return;
    if (on) {
      parkedH = el.style.height;
      el.style.height = "";
    } else {
      el.style.height = parkedH;
      parkedH = "";
    }
    el.classList.toggle("osm-shaded", on);
  };
  let unfollow = () => {};
  if ((opts.activation ?? "page") === "page") {
    // Active while the page has focus: the native shell gives every
    // Osmium window its own page, so page focus is window focus. An
    // alert (showAlert) is the front window while it's up, so the
    // window draws inactive behind it.
    const syncFocus = () => setActive(document.hasFocus() && !isModal());
    const events = ["focus", "blur", MODAL_CHANGE];
    for (const type of events) window.addEventListener(type, syncFocus);
    unfollow = () => {
      for (const type of events) window.removeEventListener(type, syncFocus);
    };
    syncFocus();
  }

  return {
    element: el,
    content,
    get active() { return active; },
    setTitle(text) { title.textContent = text; layout(); },
    setShaded,
    setActive,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      resize.disconnect();
      unfollow();
    },
  };
}
