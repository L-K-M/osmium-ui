// Viewport helpers shared by the menu types (menu bar, pop-up and
// contextual menus): the page's visible box without scroll bars, and
// keeping a menu inside it when it is taller than the space left.

export interface MenuViewport {
  readonly w: number;
  readonly h: number;
}

/** The page's visible area, without the page's scroll bars. */
export function menuViewport(): MenuViewport {
  const root = document.documentElement;
  return {
    w: root.clientWidth || window.innerWidth,
    h: root.clientHeight || window.innerHeight,
  };
}

/** Keep a fixed-position menu's left edge on screen: at its anchor,
 * pushed left by at most `rightMargin` pixels from the right edge (the
 * 2px shadow), and never left of the viewport. */
export function clampMenuLeft(left: number, width: number, vw: number,
                              rightMargin = 2): number {
  return Math.max(0, Math.min(Math.round(left), vw - width - rightMargin));
}

/** Make the menu fit below `top`: when its natural height runs past the
 * viewport less `bottomMargin` rows, cap its height and let it scroll
 * vertically (hiding sideways overflow so the shadow cannot make a
 * horizontal scroll bar). Clearing the cap restores the natural height
 * and shadow when a resize makes room. Returns whether it scrolls. */
export function fitMenuHeight(el: HTMLElement, top: number, vh: number,
                              bottomMargin = 2): boolean {
  const scrolled = el.scrollTop;
  el.style.maxHeight = "";
  el.style.overflowY = "";
  el.style.overflowX = "";
  const avail = Math.max(0, vh - top - bottomMargin);
  if (el.offsetHeight <= avail) return false;
  el.style.maxHeight = `${avail}px`;
  el.style.overflowY = "auto";
  el.style.overflowX = "hidden";
  el.scrollTop = scrolled;
  return true;
}
