// Mac OS 8 little arrows: a 16 x 30 stack of two native arrow buttons
// that step a value up or down. A press steps at once, keeps stepping
// while held (250ms delay, then every 50ms, like the scroll bars), and
// releases over the arrow; ArrowUp and ArrowDown step too, including
// from an optional number field beside it, as the HIG's clock control
// does (pp. 35-37). Looks come from osmium.css (.osm-stepper).
import { inside } from "./controls.js";
import { installOsmium } from "./install.js";

/** Delay before a held arrow starts repeating, and the repeat period. */
const REPEAT_DELAY_MS = 250;
const REPEAT_MS = 50;

export interface StepperOptions {
  /** Called with +1 for the up arrow and -1 for the down arrow. */
  onStep(delta: 1 | -1): void;
  /** The group's accessible name and the prefix of the buttons' names
   * ("Increase Copies", "Decrease Copies"). Defaults to "Stepper". */
  label?: string;
  /** An optional input (the number field beside the arrows): ArrowUp
   * and ArrowDown pressed in it step too. */
  input?: HTMLInputElement;
  /** Start disabled. */
  disabled?: boolean;
}

export interface OsmiumStepper {
  readonly element: HTMLElement;
  /** Disable or enable both arrows, dimming them. */
  setDisabled(disabled: boolean): void;
  /** Stop a press in progress, remove the listeners and the buttons
   * and restore the attributes and class the mount added. */
  destroy(): void;
}

/** Wire little arrows in `host`: adds the `.osm-stepper` class, a
 * `role="group"` with the label, and the two native buttons (which are
 * taken out again by destroy()). Throws if `host` is already mounted. */
export function mountStepper(host: HTMLElement,
                             opts: StepperOptions): OsmiumStepper {
  if (mounted.has(host)) throw new Error("this element has little arrows");
  mounted.add(host);
  void installOsmium().catch(() => {}); // the arrows are sprites

  const hadClass = host.classList.contains("osm-stepper");
  const prevRole = host.getAttribute("role");
  const prevLabel = host.getAttribute("aria-label");
  const label = opts.label ?? "Stepper";
  host.classList.add("osm-stepper");
  host.setAttribute("role", "group");
  if (opts.label !== undefined || prevLabel === null)
    host.setAttribute("aria-label", label);

  const listening = new AbortController();
  const signal = listening.signal;
  let destroyed = false;
  let disabled = opts.disabled ?? false;
  let stopPress: (() => void) | null = null;

  const up = document.createElement("button");
  up.type = "button";
  up.className = "osm-step osm-step-up";
  up.setAttribute("aria-label", `Increase ${label}`);
  const down = document.createElement("button");
  down.type = "button";
  down.className = "osm-step osm-step-down";
  down.setAttribute("aria-label", `Decrease ${label}`);
  host.append(up, down);

  const applyDisabled = () => {
    up.disabled = disabled;
    down.disabled = disabled;
    host.classList.toggle("osm-disabled", disabled);
  };

  function step(delta: 1 | -1): void {
    if (!destroyed && !disabled) opts.onStep(delta);
  }

  function wire(btn: HTMLButtonElement, delta: 1 | -1): void {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || disabled) return;
      e.preventDefault();
      e.stopPropagation();
      btn.setPointerCapture?.(e.pointerId);
      btn.classList.add("osm-pressed");
      let x = e.clientX, y = e.clientY;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let active = true;
      const over = () => inside(btn, x, y);
      const stop = () => {
        active = false;
        clearTimeout(timer);
        btn.removeEventListener("pointermove", move);
        btn.removeEventListener("pointerup", end);
        btn.removeEventListener("pointercancel", end);
        btn.removeEventListener("lostpointercapture", end);
        btn.classList.remove("osm-pressed");
        if (stopPress === stop) stopPress = null;
      };
      const tick = () => {
        if (!active) return;
        if (!btn.isConnected) { stop(); return; }
        if (over() && !disabled) step(delta);
        else btn.classList.remove("osm-pressed");
        // onStep may have disabled, destroyed or otherwise ended the
        // press; only a still-active press schedules the next tick.
        if (active) timer = setTimeout(tick, REPEAT_MS);
      };
      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        x = ev.clientX; y = ev.clientY;
        btn.classList.toggle("osm-pressed", over() && !disabled);
      };
      const end = (ev: Event) => {
        const pe = ev as PointerEvent;
        if (pe.pointerId !== undefined && pe.pointerId !== e.pointerId)
          return;
        stop();
      };
      stopPress?.();
      stopPress = stop;
      step(delta);
      if (active) timer = setTimeout(tick, REPEAT_DELAY_MS);
      btn.addEventListener("pointermove", move);
      btn.addEventListener("pointerup", end);
      btn.addEventListener("pointercancel", end);
      btn.addEventListener("lostpointercapture", end);
    }, { signal });
    // Keyboard and assistive-technology activation (detail 0).
    btn.addEventListener("click", (e) => {
      if (e.detail === 0) step(delta);
    }, { signal });
  }
  wire(up, 1);
  wire(down, -1);

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    if (e.target === opts.input && opts.input?.disabled) return;
    e.preventDefault();
    step(e.key === "ArrowUp" ? 1 : -1);
  };
  host.addEventListener("keydown", onKey, { signal });
  opts.input?.addEventListener("keydown", onKey, { signal });

  applyDisabled();

  return {
    element: host,
    setDisabled(on) {
      disabled = on;
      if (destroyed) return;
      if (on) stopPress?.();
      applyDisabled();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopPress?.();
      listening.abort();
      mounted.delete(host);
      up.remove();
      down.remove();
      if (!hadClass) host.classList.remove("osm-stepper");
      host.classList.remove("osm-disabled");
      if (prevRole === null) host.removeAttribute("role");
      else host.setAttribute("role", prevRole);
      if (opts.label !== undefined || prevLabel === null) {
        if (prevLabel === null) host.removeAttribute("aria-label");
        else host.setAttribute("aria-label", prevLabel);
      }
    },
  };
}

const mounted = new WeakSet<HTMLElement>();
