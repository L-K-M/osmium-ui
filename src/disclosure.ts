// Mac OS 8 disclosure triangles: a native button with a 10 x 10
// triangle sprite (9 x 9 plus its 1px gray shadow) that points right
// when collapsed and down when expanded. The label is the button's
// text; aria-expanded carries the state to assistive technology. The
// HIG's Finder list view opens with Command-Right and closes with
// Command-Left (pp. 37-39, 84); this also accepts ArrowRight and
// ArrowLeft without the modifier while the button has the keyboard.
import { installOsmium } from "./install.js";

export interface DisclosureOptions {
  /** Initial state. Defaults to the element's aria-expanded="true". */
  open?: boolean;
  /** The reader toggled the triangle (not setOpen with notify false). */
  onToggle?(open: boolean): void;
}

export interface OsmiumDisclosure {
  readonly element: HTMLElement;
  readonly open: boolean;
  /** Open or close the triangle, reporting it unless `notify` is false.
   * Throws after destroy(). */
  setOpen(open: boolean, notify?: boolean): void;
  /** Remove the listeners and restore the attributes and classes the
   * mount added; the element stays as it was. */
  destroy(): void;
}

/** Turn `el` into a disclosure triangle control, collapsed unless
 * `open` says otherwise. Works on a native <button> (the expected
 * markup) or any element, adding role="button" and tabindex="0" when
 * needed. Adds the class, sets aria-expanded and listens for clicks
 * and the arrow keys. Throws if the element is already mounted. */
export function mountDisclosure(el: HTMLElement,
                                opts: DisclosureOptions = {}): OsmiumDisclosure {
  if (mounted.has(el)) throw new Error("this element has a disclosure");
  mounted.add(el);
  void installOsmium().catch(() => {}); // the triangles are sprites
  const native = el.tagName === "BUTTON";
  const hadClass = el.classList.contains("osm-disclosure");
  const prevExpanded = el.getAttribute("aria-expanded");
  const prevRole = el.getAttribute("role");
  const prevTabIndex = el.getAttribute("tabindex");
  const prevType = native ? el.getAttribute("type") : null;

  el.classList.add("osm-disclosure");
  if (native) (el as HTMLButtonElement).type = "button";
  else {
    el.setAttribute("role", "button");
    if (prevTabIndex === null || Number(prevTabIndex) < 0) el.tabIndex = 0;
  }

  let open = opts.open ?? prevExpanded === "true";
  let destroyed = false;
  const disabled = () =>
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("aria-disabled") === "true";

  const apply = () => el.setAttribute("aria-expanded", String(open));

  function change(next: boolean): void {
    if (destroyed || next === open) return;
    open = next;
    apply();
    opts.onToggle?.(open);
  }

  const onClick = () => {
    if (!destroyed && !disabled()) change(!open);
  };
  const onKey = (e: KeyboardEvent) => {
    if (destroyed || disabled()) return;
    if (!native && (e.key === "Enter" || e.key === " ") &&
        !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) change(!open);
      return;
    }
    if (e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight" && !open) {
      e.preventDefault();
      change(true);
    } else if (e.key === "ArrowLeft" && open) {
      e.preventDefault();
      change(false);
    }
  };

  el.addEventListener("click", onClick);
  el.addEventListener("keydown", onKey);
  apply();

  return {
    element: el,
    get open() { return open; },
    setOpen(next, notify = true) {
      if (destroyed) throw new Error("this disclosure was destroyed");
      if (next === open) return;
      open = next;
      apply();
      if (notify) opts.onToggle?.(open);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKey);
      mounted.delete(el);
      if (!hadClass) el.classList.remove("osm-disclosure");
      if (native) {
        if (prevType === null) el.removeAttribute("type");
        else el.setAttribute("type", prevType);
      } else {
        if (prevRole === null) el.removeAttribute("role");
        else el.setAttribute("role", prevRole);
        if (prevTabIndex === null) el.removeAttribute("tabindex");
        else el.setAttribute("tabindex", prevTabIndex);
      }
      if (prevExpanded === null) el.removeAttribute("aria-expanded");
      else el.setAttribute("aria-expanded", prevExpanded);
    },
  };
}

const mounted = new WeakSet<HTMLElement>();
