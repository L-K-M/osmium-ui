// Hosts a page's Osmium window. In a native shell (a WKWebView app
// using the Swift host in macos/OsmiumWindows.swift) every window is a
// borderless NSWindow that the page draws completely, so the chrome's
// gestures go to the shell as window ops, which it applies to the
// window whose page sent them:
//
//   winClose            close the window
//   winZoom             toggle between the user and standard frames
//   winShade {on}       fold to the titlebar (windowshade) and back
//   winGrow             track the grow box (bottom-right resize)
//   winResize {dw,dh}   keyboard resize from the focused grow box
//   dragWindow          move the window with the mouse
//
// A page with a beforeClose hook also installs window.__osmiumRequestClose,
// which the Swift host calls (through callAsyncJavaScript) when the
// shell's own Close command asks whether the window may close; a page
// without it closes as before.
//
// By default the ops go to the "osmium" script message handler; an app
// with its own page-to-shell channel passes `post`. In a browser tab
// the same page fills the tab and does what a tab can: close a
// script-opened tab, resize one, fold the window in CSS. Escape closes
// the window (unless the page takes the key or the focus is in a text
// field), the way Finsical's panels close; pass escape: "ignore" for a
// document window that shouldn't.
import { isModal } from "./modal.js";
import { mountWindow } from "./window.js";
import type { Activation, OsmiumWindow, WindowKind } from "./window.js";

export interface Size { w: number; h: number }

/** A window gesture for the native shell (see the table above). */
export type WindowOp =
  | { op: "winClose" } | { op: "winZoom" } | { op: "winGrow" }
  | { op: "winResize"; dw: number; dh: number }
  | { op: "dragWindow" } | { op: "winShade"; on: boolean };

export interface HostOptions {
  title: string;
  /** Defaults to "document". A "utility" window has the crosshatched
   * top drag region of a floating palette (drawn from the HIG, not
   * measured). */
  kind?: WindowKind;
  /** Show the zoom box. `standard` is the zoomed size in a browser tab;
   * a native window zooms to its OsmiumWindowSpec size instead. */
  zoom?: { standard: Size };
  /** Show the grow box. `min` bounds the resize in a browser tab; a
   * native window uses its OsmiumWindowSpec minSize. The focused grow
   * box also resizes with the arrow keys (1px, Shift 10px). */
  grow?: { min: Size };
  /** Send a window op to the native shell. Defaults to the "osmium"
   * WKScriptMessageHandler (a no-op when there is none). */
  post?: (op: WindowOp) => void;
  /** Whether a native shell hosts the page. Defaults to true when
   * `post` is given, else to whether the "osmium" handler exists. */
  native?: boolean;
  /** What Escape does. Defaults to "close". */
  escape?: EscapeKey;
  /** Asked before the window closes from its close box, Escape,
   * hosted.close() or the native shell's Close command. Return true
   * (or a Promise of true) to let it close; any other result, or a
   * throw, keeps it open so the page can ask about unsaved changes.
   * While an answer is pending, further close requests are ignored.
   * hostWindow also installs window.__osmiumRequestClose, which resolves
   * the answer without closing, for the native host to call. */
  beforeClose?: () => boolean | Promise<boolean>;
  /** What draws the window active. Defaults to "page": the page's
   * focus, and inactive while an alert is up. With "manual" only
   * `window.setActive` and alerts with this window as `parent` do: the
   * app follows the native window's key state itself. */
  activation?: Activation;
}

/** What Escape does in a hosted window. */
export type EscapeKey =
  /** Close the window, unless the page took the key or the focus is in
   * a text field. */
  | "close"
  /** Nothing: the page handles Escape itself, if at all. */
  | "ignore";

export interface HostedWindow {
  /** The drawn window. Shade through setShaded below, not through it,
   * so the native window follows. */
  readonly window: OsmiumWindow;
  readonly shaded: boolean;
  /** Fold the window to its titlebar or unfold it, as its collapse box
   * does. */
  setShaded(on: boolean): void;
  close(): void;
  /** Remove every listener and observer hostWindow and the window added
   * to the page (Escape, resize, a grow in progress, and the window's
   * own, see OsmiumWindow.destroy), so windows can be hosted and
   * destroyed again and again without leaks. The chrome stays but its
   * boxes no longer act, and close() and setShaded() do nothing; take
   * the element out yourself, and host the next window on a fresh
   * element. */
  destroy(): void;
}

type Handlers = { osmium?: { postMessage(m: unknown): void } };
const handler = () =>
  (window as { webkit?: { messageHandlers?: Handlers } })
    .webkit?.messageHandlers?.osmium;

/** A shaded native window is titlebar-only (~23px tall); an expanded
 * one is far taller. A viewport growing across this height means the
 * shell expanded the window (reopening a window closed while shaded),
 * so the page's fold state follows. Tab switches and minimizing leave
 * the height alone and keep the fold. */
const SHADED_MAX_H = 60;

/** Mount an Osmium window on `el` and wire its boxes to the native
 * shell, or to the browser tab the page runs in. */
export function hostWindow(el: HTMLElement,
                           opts: HostOptions): HostedWindow {
  const native = opts.native ?? (opts.post !== undefined || !!handler());
  const post = opts.post ?? ((op: WindowOp) => handler()?.postMessage(op));
  let shaded = false;
  let destroyed = false;

  const beforeClose = opts.beforeClose;
  /** One close question is open at a time, whichever path (the page's
   * close box/Escape/close() or the native shell's bridge) asked it;
   * both paths share this guard, and only the asking path gets the
   * answer that can close the window. */
  let pendingClose: "page" | "bridge" | null = null;
  const finishClose = () => {
    if (destroyed) return;
    post({ op: "winClose" });
    if (!native) window.close(); // no-op unless script-opened
  };
  const reportCloseError = (err: unknown) => {
    console.error("Osmium beforeClose failed; keeping the window open", err);
  };
  /** beforeClose's answer, true when there is no hook. Never throws. */
  const askClose = (): boolean | Promise<boolean> => {
    if (!beforeClose) return true;
    try {
      const answer = beforeClose();
      if (answer === true || answer === false) return answer;
      return Promise.resolve(answer).then(
        (ok) => ok === true,
        (err: unknown) => { reportCloseError(err); return false; });
    } catch (err) {
      reportCloseError(err);
      return false;
    }
  };
  /** Ask once. A page close posts winClose when allowed; a shell close
   * resolves true so the shell closes the window itself. A request from
   * the other path while a question is pending is ignored (false), so
   * the answer closes the window only once. */
  const requestClose = (source: "page" | "bridge"):
    boolean | Promise<boolean> => {
    if (destroyed) return source === "bridge";
    if (!beforeClose) {
      if (source === "page") finishClose();
      return true;
    }
    if (pendingClose) return false;
    pendingClose = source;
    const answer = askClose();
    if (typeof answer === "boolean") {
      const allowed = answer && !destroyed;
      if (pendingClose === source) pendingClose = null;
      if (source === "page" && allowed) finishClose();
      return allowed;
    }
    return Promise.resolve(answer).then((ok) => {
      const allowed = ok === true && !destroyed;
      if (pendingClose === source) pendingClose = null;
      if (source === "page" && allowed) finishClose();
      return allowed;
    });
  };
  const close = () => {
    if (destroyed) return;
    if (!beforeClose) { finishClose(); return; }
    void requestClose("page");
  };

  let tabSize: Size | null = null;
  const zoom = () => {
    if (shaded || !opts.zoom) return;
    if (native) { post({ op: "winZoom" }); return; }
    if (tabSize) {
      window.resizeTo(tabSize.w, tabSize.h);
      tabSize = null;
    } else {
      tabSize = { w: window.outerWidth, h: window.outerHeight };
      window.resizeTo(opts.zoom.standard.w, opts.zoom.standard.h);
    }
  };

  const setShade = (on: boolean) => {
    shaded = on;
    win.setShaded(on);
    post({ op: "winShade", on });
  };

  /** Ends the grow in a browser tab that is in progress, if one is. */
  let endGrow: (() => void) | null = null;
  const grow = (e: PointerEvent) => {
    e.preventDefault();
    if (native) { post({ op: "winGrow" }); return; }
    endGrow?.(); // one grow at a time
    // In a tab: resize the drawn window itself, top-left pinned.
    const min = opts.grow!.min;
    const r = el.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY, w0 = r.width, h0 = r.height;
    el.style.left = `${r.left}px`; el.style.top = `${r.top}px`;
    el.style.right = "auto"; el.style.bottom = "auto";
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      el.style.width = `${Math.max(min.w, w0 + ev.clientX - x0)}px`;
      if (!shaded)
        el.style.height = `${Math.max(min.h, h0 + ev.clientY - y0)}px`;
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) stop();
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      endGrow = null;
    };
    endGrow = stop;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const resize = (dw: number, dh: number) => {
    if (shaded || destroyed) return;
    if (native) { post({ op: "winResize", dw, dh }); return; }
    // In a tab: change the drawn window's size, top-left pinned.
    const min = opts.grow!.min;
    const r = el.getBoundingClientRect();
    el.style.left = `${r.left}px`; el.style.top = `${r.top}px`;
    el.style.right = "auto"; el.style.bottom = "auto";
    el.style.width = `${Math.max(min.w, Math.round(r.width) + dw)}px`;
    el.style.height = `${Math.max(min.h, Math.round(r.height) + dh)}px`;
  };

  const win = mountWindow(el, {
    title: opts.title,
    ...(opts.kind ? { kind: opts.kind } : {}),
    ...(opts.activation ? { activation: opts.activation } : {}),
    onClose: close,
    ...(opts.zoom ? { onZoom: zoom } : {}),
    onCollapse: () => setShade(!shaded),
    ...(opts.grow ? { onGrow: grow, onResize: resize } : {}),
    onDrag: (e) => {
      e.preventDefault();
      post({ op: "dragWindow" });
    },
  });

  // Escape closes, unless something inside (a menu, a dialog key
  // handler) took the key: checked after the event has been through
  // every listener, whichever order they were added in. Escape typed
  // in a text field never closes the window: the field keeps it (a
  // search field clears), or a dialog's bindDialogKeys takes it from a
  // single-line edit text to press Cancel. While an alert is up
  // (showAlert), Escape is the alert's.
  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.repeat || isModal()) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t?.closest("input:not([type=checkbox]):not([type=range]), " +
                   "textarea, [contenteditable]")) return;
    setTimeout(() => { if (!e.defaultPrevented && !destroyed) close(); });
  };
  const closeOnEscape = (opts.escape ?? "close") === "close";
  if (closeOnEscape) window.addEventListener("keydown", onEscape);

  // The native shell calls this hook when its own Close command
  // (Command-W, the Window menu) asks whether the window may close;
  // pages without it answer true, so old pages close as before.
  const bridge = () => beforeClose ? requestClose("bridge") : true;
  if (beforeClose) {
    (window as unknown as Record<string, unknown>)["__osmiumRequestClose"] =
      bridge;
  }

  // A reload resets the page's fold state: put the native window back
  // in step (a no-op when it isn't shaded; ignored in a tab).
  post({ op: "winShade", on: false });
  let lastH = window.innerHeight;
  const onResize = () => {
    const h = window.innerHeight;
    if (shaded && lastH <= SHADED_MAX_H && h > SHADED_MAX_H) {
      shaded = false;
      win.setShaded(false);
    }
    lastH = h;
  };
  window.addEventListener("resize", onResize);

  return {
    window: win,
    get shaded() { return shaded; },
    setShaded: (on) => { if (!destroyed && on !== shaded) setShade(on); },
    close: () => { if (!destroyed) close(); },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      pendingClose = null;
      const w = window as unknown as Record<string, unknown>;
      if (beforeClose && w["__osmiumRequestClose"] === bridge)
        delete w["__osmiumRequestClose"];
      endGrow?.();
      if (closeOnEscape) window.removeEventListener("keydown", onEscape);
      window.removeEventListener("resize", onResize);
      win.destroy();
    },
  };
}
