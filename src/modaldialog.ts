// A movable modal dialog: a Mac OS 8 dialog with a title bar to drag it
// by and content of the caller's own, holding the rest of the page
// until closed. It shares the modal stack (modal.ts) with alerts, so
// the page is inert, the menu bar dims and ignores its key equivalents,
// menus close, the parent window draws inactive, the page's
// bindDialogKeys stand down, and an alert can open over the dialog.
// Looks come from osmium.css: the document window frame and title bar
// without boxes, its content on the dialog face. The frame was not
// measured from a Mac OS 8 animated capture (the demo built its dialogs
// the same way before this module existed).
import { alertPosition } from "./alert.js";
import {
  handleDialogKey, part, swallowClick,
} from "./controls.js";
import { openModal } from "./modal.js";
import { mountWindow } from "./window.js";
import type { OsmiumWindow } from "./window.js";

/** Where a dialog appears. */
export type ModalDialogPosition =
  /** Centered below any .osm-menubar, a fifth of the free height down. */
  | "screen"
  /** Centered on `parent`, a fifth of its free height down, below its
   * title bar. Needs `parent`. */
  | "parent";

export interface ModalDialogOptions {
  readonly title: string;
  /** The outline box's size, in pixels (the 1px shadow hangs outside). */
  readonly width: number;
  readonly height: number;
  /** The window the dialog is about: drawn inactive while the dialog is
   * up, and what "parent" centers on. */
  readonly parent?: OsmiumWindow;
  /** Defaults to "screen". */
  readonly position?: ModalDialogPosition;
  /** Called for each press outside the dialog, where Mac OS plays the
   * system alert sound. */
  readonly onBeep?: () => void;
  /** Called once when close() takes the dialog down. */
  readonly onClose?: () => void;
}

export interface ModalDialogKeys {
  ok?: () => void;
  cancel?: () => void;
}

export interface OsmiumModalDialog {
  /** The dialog box: its outline box (the 1px shadow hangs outside). */
  readonly element: HTMLElement;
  /** Fill this with the dialog's content. */
  readonly content: HTMLElement;
  /** The window chrome mounted on the box (no close, zoom or collapse
   * boxes). */
  readonly window: OsmiumWindow;
  /** Whether close() has taken the dialog down. */
  readonly closed: boolean;
  /** Wire Return/Enter to `ok` and Escape/Command-period to `cancel`,
   * with the Dialog Manager's rules for one-line `input.osm-edit`
   * fields, input methods and prevented events (see bindDialogKeys).
   * Returns a function that removes this binding. */
  bindKeys(ok: HTMLButtonElement | null, cancel: HTMLButtonElement | null,
           actions: ModalDialogKeys): () => void;
  /** Take the dialog down, restore the page, the parent window and the
   * focus it had before, and call onClose. Does nothing afterwards. */
  close(): void;
}

interface DialogViewport {
  readonly w: number;
  readonly h: number;
  readonly top: number;
}

/** The page's visible area, and where any menu bar ends. */
function viewport(): DialogViewport {
  const root = document.documentElement;
  const bar = document.querySelector(".osm-menubar");
  return {
    w: root.clientWidth || window.innerWidth,
    h: root.clientHeight || window.innerHeight,
    top: bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0,
  };
}

/** Show a movable modal dialog with empty content, and return its
 * handle. It is added to document.body, centered like an alert, and
 * holds the page until close(). Throws for invalid sizes, an unknown
 * position, or "parent" without `parent`. */
export function showModalDialog(opts: ModalDialogOptions): OsmiumModalDialog {
  const position = opts.position ?? "screen";
  if (position !== "screen" && position !== "parent")
    throw new TypeError(`unknown dialog position "${String(position)}"`);
  if (position === "parent" && !opts.parent)
    throw new Error('a dialog with position "parent" needs a parent window');
  if (!Number.isFinite(opts.width) || opts.width <= 0 ||
      !Number.isFinite(opts.height) || opts.height <= 0)
    throw new RangeError("a dialog's width and height must be positive numbers");

  const size = { w: opts.width, h: opts.height };
  const layer = part("div", "osm-modal-layer");
  const box = part("div", "osm-modal-dialog");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", opts.title);
  box.tabIndex = -1;
  box.style.width = `${size.w}px`;
  box.style.height = `${size.h}px`;
  const content = part("div", "osm-content");
  box.append(content);
  document.body.append(layer, box);

  let moved = false;
  let closed = false;
  let binding: {
    ok: HTMLButtonElement | null;
    cancel: HTMLButtonElement | null;
    actions: ModalDialogKeys;
  } | null = null;
  let endDrag: (() => void) | null = null;

  const win = mountWindow(box, {
    title: opts.title,
    activation: "manual",
    onDrag: (e) => startDrag(e),
  });
  const session = openModal(box, layer, opts.parent, "dialog");

  function keepInView(p: { x: number; y: number }, v: DialogViewport) {
    return {
      x: Math.max(0, Math.min(p.x, v.w - size.w - 1)),
      y: Math.max(v.top, Math.min(p.y, v.h - size.h - 1)),
    };
  }

  function place(): void {
    const v = viewport();
    let p: { x: number; y: number };
    if (moved) {
      p = keepInView({
        x: parseFloat(box.style.left) || 0,
        y: parseFloat(box.style.top) || 0,
      }, v);
    } else if (position === "parent" && opts.parent) {
      const r = opts.parent.element.getBoundingClientRect();
      p = alertPosition(size, {
        x: Math.round(r.left), y: Math.round(r.top),
        w: Math.round(r.width), h: Math.round(r.height),
      }, "parent", v);
    } else {
      p = alertPosition(size, { x: 0, y: v.top, w: v.w, h: v.h - v.top },
                        "screen", v);
    }
    box.style.left = `${p.x}px`;
    box.style.top = `${p.y}px`;
  }

  function startDrag(e: PointerEvent): void {
    e.preventDefault();
    endDrag?.();
    const x0 = (parseFloat(box.style.left) || 0) - e.clientX;
    const y0 = (parseFloat(box.style.top) || 0) - e.clientY;
    const pointerId = e.pointerId;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      moved = true;
      const p = keepInView({
        x: Math.round(x0 + ev.clientX),
        y: Math.round(y0 + ev.clientY),
      }, viewport());
      box.style.left = `${p.x}px`;
      box.style.top = `${p.y}px`;
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      end();
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (endDrag === end) endDrag = null;
    };
    endDrag = end;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  /** Focusable controls inside the dialog, in DOM order, without
   * invisible or inert ones; a native radio group is one stop (its
   * checked radio, else its first). */
  function focusables(): HTMLElement[] {
    const visible = Array.from(box.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable]'))
      .filter((el) => {
        if (el.matches(":disabled") || el.tabIndex < 0 || el.hidden ||
            el.closest("[hidden], [inert]")) return false;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.visibility === "collapse")
          return false;
        return el.getClientRects().length > 0;
      });
    const groups = new Map<HTMLFormElement | null,
      Map<string, HTMLInputElement[]>>();
    for (const el of visible) {
      if (!(el instanceof HTMLInputElement) || el.type !== "radio" || !el.name)
        continue;
      let byName = groups.get(el.form);
      if (!byName) {
        byName = new Map();
        groups.set(el.form, byName);
      }
      const list = byName.get(el.name) ?? [];
      list.push(el);
      byName.set(el.name, list);
    }
    const keep = new Set<HTMLElement>();
    for (const byName of groups.values())
      for (const radios of byName.values())
        keep.add(radios.find((r) => r.checked) ?? radios[0]!);
    return visible.filter((el) =>
      !(el instanceof HTMLInputElement && el.type === "radio" && el.name) ||
      keep.has(el));
  }

  function cycleFocus(d: 1 | -1): void {
    const list = focusables();
    const n = list.length;
    if (!n) return;
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n;
    list[next]!.focus();
  }

  function onDialogKey(e: KeyboardEvent): void {
    if (e.type !== "keydown" || e.defaultPrevented) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t?.closest(".osm-menu")) return;
    if (e.key === "Tab") {
      e.preventDefault();
      cycleFocus(e.shiftKey ? -1 : 1);
      return;
    }
    if (binding) handleDialogKey(e, binding.ok, binding.cancel, binding.actions);
  }

  function canScroll(t: EventTarget | null): boolean {
    if (!(t instanceof Element)) return false;
    if (t.closest("input, textarea, select, [contenteditable]")) return true;
    for (let el: Element | null = t; el && el !== box; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)
        continue;
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflowX) ||
          /(auto|scroll)/.test(style.overflowY)) return true;
    }
    return false;
  }

  // Presses on the layer beep and do nothing else; a press inside the
  // dialog stays there. Wheels over non-scrolling parts keep the page
  // behind from scrolling.
  layer.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    swallowClick();
    opts.onBeep?.();
  });
  for (const target of [layer, box]) {
    for (const type of ["wheel", "touchmove"] as const) {
      target.addEventListener(type, (e) => {
        if (target === box && canScroll(e.target)) return;
        e.preventDefault();
      }, { passive: false });
    }
  }

  window.addEventListener("resize", place);
  // Target handlers inside the dialog run first, then this bubble
  // listener, so a content control can preventDefault a key; page
  // listeners never see the key because modal.ts's box guard stops it.
  box.addEventListener("keydown", onDialogKey);
  place();
  box.focus({ preventScroll: true });
  session.takeKeys(onDialogKey);

  return {
    element: box,
    content: win.content,
    window: win,
    get closed() { return closed; },
    bindKeys(ok, cancel, actions) {
      const wrapped: ModalDialogKeys = {};
      if (actions.ok) wrapped.ok = () => { if (!closed) actions.ok!(); };
      if (actions.cancel)
        wrapped.cancel = () => { if (!closed) actions.cancel!(); };
      const b = { ok, cancel, actions: wrapped };
      binding = b;
      return () => { if (binding === b) binding = null; };
    },
    close() {
      if (closed) return;
      closed = true;
      binding = null;
      endDrag?.();
      window.removeEventListener("resize", place);
      box.removeEventListener("keydown", onDialogKey);
      layer.remove();
      box.remove();
      session.end();
      win.destroy();
      opts.onClose?.();
    },
  };
}

