// A Window menu of an application's open windows, for mountMenuBar:
// one item per window, a check mark beside the active one, choosing an
// item brings its window forward. The items are built each time the
// menu opens (Menu.items), so opening, closing and switching windows
// need no menu rebuild; the menu itself is drawn by the measured menu
// bar code, so this adds no pixels of its own.
import type { Menu, MenuEntry, MenuItem } from "./menubar.js";

/** One open window in a Window menu. */
export interface WindowMenuEntry {
  /** Title shown in the menu. */
  readonly title: string;
  /** Whether this is the active window: its item is checked. */
  readonly active?: boolean | undefined;
  /** Called when the item is chosen (bring the window forward). An
   * entry without it is drawn dimmed and cannot be chosen. */
  readonly activate?: () => void;
}

/** The items of a Window menu for `windows`, built every time they are
 * read; see WindowMenuEntry. */
export function windowMenuItems(
  windows: () => readonly WindowMenuEntry[],
): MenuItem[] {
  return windows().map((w): MenuItem => ({
    title: w.title,
    checked: w.active === true,
    ...(w.activate ? { action: w.activate } : {}),
  }));
}

/** A complete menu for `mountMenuBar`, titled `title` ("Window" by
 * default), listing the open windows:
 *
 *   mountMenuBar(bar, [
 *     // ...your other menus
 *     windowMenu(() => wins.map((w) => ({
 *       title: w.title,
 *       active: w.win.active,
 *       activate: () => bringToFront(w),
 *     }))),
 *   ]);
 */
export function windowMenu(
  windows: () => readonly WindowMenuEntry[],
  title = "Window",
): Menu {
  return {
    title,
    items: (): readonly MenuEntry[] => windowMenuItems(windows),
  };
}
