// Browser-side movement for windows floating in a page: the standard
// half of mountWindow's onDrag, onGrow and onZoom callbacks. A native
// shell moves its own windows instead; a page with one fixed window
// needs none of this.

interface Size { w: number; h: number }
interface Frame extends Size { x: number; y: number }

export interface WindowMovementOptions {
  /** Smallest element size a grow leaves. Without it, grow() throws. */
  readonly minSize?: Size;
  /** The element size the zoom box zooms to, fixed or worked out from
   * the current size (a Finder window fitting its items, say). Without
   * it, zoom() throws. */
  readonly standardSize?: Size | ((current: Size) => Size);
  /** Highest y a drag or zoom uses, typically the menu bar's height.
   * Default 0. */
  readonly top?: number;
  /** How much of a dragged window stays visible in either direction.
   * Default 40. */
  readonly keepVisible?: number;
  /** Room kept between a zoomed window and the screen's edges. Default 8. */
  readonly margin?: number;
}

export interface WindowMovement {
  /** mountWindow's onDrag: follow this press, keeping `top` clear and
   * `keepVisible` pixels of the window on screen. */
  drag(e: PointerEvent): void;
  /** mountWindow's onGrow: follow this press from the pinned top left,
   * no smaller than `minSize`. */
  grow(e: PointerEvent): void;
  /** mountWindow's onZoom: alternate the user frame and the standard
   * frame, kept on screen with `margin` around it. */
  zoom(): void;
  /** End every drag or grow in progress and ignore later calls. */
  destroy(): void;
}

function whole(n: number, what: string): void {
  if (!Number.isInteger(n) || n < 0)
    throw new RangeError(`${what} must be a whole number, 0 or more`);
}

function checkSize(s: Size, what: string): void {
  if (!Number.isInteger(s.w) || !Number.isInteger(s.h) || s.w < 1 || s.h < 1)
    throw new RangeError(`${what} must be whole-pixel dimensions, 1 or more`);
}

/** Attach browser-window movement to an absolutely positioned element
 * and return the callbacks to give mountWindow. Moving converts the
 * element to left/top positioning. Sizes count the element as CSS sees
 * it; the one-pixel drop shadow outside the element is not included. */
export function attachWindowMovement(
  el: HTMLElement, opts: WindowMovementOptions = {},
): WindowMovement {
  const top = opts.top ?? 0;
  const keepVisible = opts.keepVisible ?? 40;
  const margin = opts.margin ?? 8;
  whole(top, "top");
  whole(keepVisible, "keepVisible");
  whole(margin, "margin");
  if (opts.minSize) checkSize(opts.minSize, "minSize");
  if (opts.standardSize && typeof opts.standardSize !== "function")
    checkSize(opts.standardSize, "standardSize");

  let destroyed = false;
  let userFrame: Frame | null = null;
  const active = new Set<() => void>();

  const frame = (): Frame => ({
    x: el.offsetLeft, y: el.offsetTop,
    w: el.offsetWidth, h: el.offsetHeight,
  });

  function setFrame(f: Frame): void {
    Object.assign(el.style, {
      left: `${f.x}px`, top: `${f.y}px`, right: "auto", bottom: "auto",
      width: `${f.w}px`, height: `${f.h}px`,
    });
  }

  function pin(): void {
    const f = frame();
    Object.assign(el.style, {
      left: `${f.x}px`, top: `${f.y}px`, right: "auto", bottom: "auto",
    });
  }

  /** Follow one pointer until it is released, cancelled or destroyed. */
  function track(e: PointerEvent, move: (ev: PointerEvent) => void): void {
    if (destroyed) return;
    e.preventDefault();
    let stop = () => {};
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId && !destroyed) move(ev);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) stop();
    };
    stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      active.delete(stop);
    };
    active.add(stop);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function standardFrame(f: Frame): Frame {
    const raw = typeof opts.standardSize === "function"
      ? opts.standardSize({ w: f.w, h: f.h }) : opts.standardSize;
    if (!raw) throw new Error("window movement zoom needs standardSize");
    checkSize(raw, "standardSize");
    const size = {
      w: Math.min(raw.w, Math.max(1, window.innerWidth - 2 * margin)),
      h: Math.min(raw.h, Math.max(1, window.innerHeight - top - 2 * margin)),
    };
    return {
      ...size,
      x: Math.max(margin,
                  Math.min(f.x, window.innerWidth - margin - size.w)),
      y: Math.max(top + margin,
                  Math.min(f.y, window.innerHeight - margin - size.h)),
    };
  }

  return {
    drag(e) {
      if (destroyed) return;
      pin();
      const dx = e.clientX - el.offsetLeft;
      const dy = e.clientY - el.offsetTop;
      track(e, (ev) => {
        const x = Math.min(window.innerWidth - keepVisible,
          Math.max(keepVisible - el.offsetWidth,
                   Math.round(ev.clientX - dx)));
        const y = Math.min(window.innerHeight - keepVisible,
          Math.max(top, Math.round(ev.clientY - dy)));
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      });
    },
    grow(e) {
      if (destroyed) return;
      if (!opts.minSize)
        throw new Error("window movement grow needs minSize");
      pin();
      const start = frame();
      const x0 = e.clientX;
      const y0 = e.clientY;
      track(e, (ev) => {
        el.style.width = `${Math.max(opts.minSize!.w,
          Math.round(start.w + ev.clientX - x0))}px`;
        if (!el.classList.contains("osm-shaded")) {
          el.style.height = `${Math.max(opts.minSize!.h,
            Math.round(start.h + ev.clientY - y0))}px`;
        }
      });
    },
    zoom() {
      if (destroyed || el.classList.contains("osm-shaded")) return;
      const f = frame();
      const standard = standardFrame(f);
      const zoomed = f.x === standard.x && f.y === standard.y &&
        f.w === standard.w && f.h === standard.h;
      if (zoomed && userFrame) {
        setFrame(userFrame);
        userFrame = null;
      } else {
        userFrame = f;
        setFrame(standard);
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const stop of [...active]) stop();
    },
  };
}
