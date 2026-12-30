// Small status icons for window headers and status lines: the 16 x 16
// stop, caution and note icons drawn from the Mac OS 8 HIG's alert
// icon figures (statusiconsprites.ts). The looks come from
// osmium.css (.osm-status-icon and its data-kind); this module wires
// the class, sprite kind and accessible name.
import { installOsmium } from "./install.js";

/** Which alert-like icon a status icon shows. */
export type StatusIconKind = "stop" | "caution" | "note";

export interface OsmiumStatusIcon {
  readonly element: HTMLElement;
  readonly kind: StatusIconKind;
  /** Change the icon shown. Throws for an unknown kind or after
   * destroy(). */
  set(kind: StatusIconKind): void;
  /** Remove what mountStatusIcon added: the class, data-kind and the
   * role and aria-label (restoring any they had before). The element
   * stays in the page. */
  destroy(): void;
}

const KINDS: readonly StatusIconKind[] = ["stop", "caution", "note"];
const LABELS: Readonly<Record<StatusIconKind, string>> = {
  stop: "Stop", caution: "Caution", note: "Note",
};

const mounted = new WeakSet<HTMLElement>();

function checkKind(kind: string): asserts kind is StatusIconKind {
  if (!KINDS.includes(kind as StatusIconKind))
    throw new TypeError(`unknown status icon kind "${kind}"`);
}

/** Turn `el` into an accessible status-icon image (`role="img"`, an
 * aria-label naming the kind, class osm-status-icon and a data-kind
 * for the sprite). Throws if `el` already has a status icon or `kind`
 * is unknown. */
export function mountStatusIcon(el: HTMLElement,
                                kind: StatusIconKind): OsmiumStatusIcon {
  checkKind(kind);
  if (mounted.has(el)) throw new Error("this element already has a status icon");
  mounted.add(el);
  void installOsmium().catch(() => {}); // the icon is a sprite

  const hadClass = el.classList.contains("osm-status-icon");
  const before = {
    kind: el.getAttribute("data-kind"),
    role: el.getAttribute("role"),
    label: el.getAttribute("aria-label"),
  };
  let current = kind;
  let destroyed = false;

  const draw = (next: StatusIconKind) => {
    current = next;
    el.classList.add("osm-status-icon");
    el.dataset["kind"] = next;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", LABELS[next]);
  };
  const restore = (name: string, value: string | null) => {
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  };
  draw(kind);

  return {
    element: el,
    get kind() { return current; },
    set(next) {
      if (destroyed) throw new Error("this status icon was destroyed");
      checkKind(next);
      if (next !== current) draw(next);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      mounted.delete(el);
      if (!hadClass) el.classList.remove("osm-status-icon");
      restore("data-kind", before.kind);
      restore("role", before.role);
      restore("aria-label", before.label);
    },
  };
}
